'use strict';

/**
 * Family Media Network Stripe webhook handler (Express-style).
 *
 * This is build-ready integration code, not a deployed endpoint. It is
 * not wired to a route yet, and the stripe / @supabase/supabase-js
 * packages are not installed; clients are injected by the caller.
 * See docs/MEMBERSHIP.md for the launch checklist. Facebook Group
 * approval/removal stays manual: this handler only records members
 * and creates admin tasks.
 * Required server-only environment variables:
 *   STRIPE_SECRET_KEY
 *   STRIPE_WEBHOOK_SECRET
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * The route must receive the raw request body for signature verification:
 *   app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), handler)
 */

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function toIsoFromUnix(seconds) {
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

function subscriptionAccessTier(status) {
  return ['active', 'trialing', 'past_due'].includes(status)
    ? 'paid_subscriber'
    : 'free';
}

async function upsertMember(supabase, email, tier, status) {
  const emailNormalized = normalizeEmail(email);
  if (!emailNormalized) throw new Error('Stripe event did not include a customer email');

  const { data, error } = await supabase
    .from('members')
    .upsert(
      {
        email: emailNormalized,
        tier,
        status,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'email_normalized' }
    )
    .select('id,email_normalized,tier,status')
    .single();

  if (error) throw error;
  return data;
}

async function updateProfileAccess(supabase, email, accessTier, expiresAt) {
  const emailNormalized = normalizeEmail(email);
  const { error } = await supabase
    .from('profiles')
    .update({
      access_tier: accessTier,
      access_expires_at: expiresAt,
      updated_at: new Date().toISOString()
    })
    .eq('email_normalized', emailNormalized);

  // A missing profile is not fatal: the member/subscription record is still
  // stored, and access can be linked when the person creates an account.
  if (error) throw error;
}

async function createAdminTask(supabase, memberId, kind, title, instructions, sourceEventId) {
  const { error } = await supabase.from('automation_tasks').insert({
    member_id: memberId,
    kind,
    title,
    instructions,
    source_event_id: sourceEventId
  });
  if (error) throw error;
}

async function recordSubscription(supabase, member, subscription, checkoutSessionId) {
  const periodEnd = toIsoFromUnix(subscription.current_period_end);
  const { error } = await supabase.from('subscriptions').upsert(
    {
      member_id: member.id,
      provider: 'stripe',
      stripe_customer_id: subscription.customer || null,
      stripe_subscription_id: subscription.id,
      stripe_checkout_session_id: checkoutSessionId || null,
      status: subscription.status,
      current_period_start: toIsoFromUnix(subscription.current_period_start),
      current_period_end: periodEnd,
      cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
      canceled_at: toIsoFromUnix(subscription.canceled_at),
      updated_at: new Date().toISOString()
    },
    { onConflict: 'stripe_subscription_id' }
  );
  if (error) throw error;
  return periodEnd;
}

async function handleStripeEvent({ stripe, supabase, event }) {
  const object = event.data.object;

  switch (event.type) {
    case 'checkout.session.completed': {
      const email = object.customer_details?.email || object.customer_email;
      const member = await upsertMember(supabase, email, 'exclusive', 'active');

      let periodEnd = null;
      if (object.subscription) {
        const subscription = await stripe.subscriptions.retrieve(object.subscription);
        periodEnd = await recordSubscription(supabase, member, subscription, object.id);
      }

      await updateProfileAccess(supabase, email, 'paid_subscriber', periodEnd);
      await createAdminTask(
        supabase,
        member.id,
        'approve_facebook_member',
        'Approve Exclusive Facebook member',
        'Match the Facebook screening email to the Stripe checkout email before approving.',
        event.id
      );
      return { handled: true, memberId: member.id };
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const customer = await stripe.customers.retrieve(object.customer);
      const email = customer.email;
      const ended = event.type === 'customer.subscription.deleted';
      const member = await upsertMember(
        supabase,
        email,
        ended ? 'free' : 'exclusive',
        ended ? 'lapsed' : 'active'
      );
      const periodEnd = await recordSubscription(supabase, member, object, null);
      await updateProfileAccess(
        supabase,
        email,
        ended ? 'free' : subscriptionAccessTier(object.status),
        periodEnd
      );

      if (ended) {
        await createAdminTask(
          supabase,
          member.id,
          'remove_facebook_member',
          'Remove lapsed Exclusive Facebook member',
          'Confirm the paid period has ended, then remove from the Exclusive group and record the decision.',
          event.id
        );
      }
      return { handled: true, memberId: member.id };
    }

    case 'invoice.payment_failed': {
      // Grace process: keep Exclusive access while payment is retried.
      // Never downgrade access on a single failed invoice.
      let email = object.customer_email;
      if (!email && object.customer) {
        const customer = await stripe.customers.retrieve(object.customer);
        email = customer.email;
      }
      if (email) {
        const member = await upsertMember(supabase, email, 'exclusive', 'active');
        await createAdminTask(
          supabase,
          member.id,
          'send_payment_issue_email',
          'Send Stripe payment-issue email',
          'Payment failed. Keep grace-period access only if the published policy allows it.',
          event.id
        );
      }
      return { handled: true };
    }

    case 'charge.refunded':
    case 'charge.dispute.created': {
      await createAdminTask(
        supabase,
        null,
        'manual_review',
        event.type === 'charge.refunded' ? 'Review Stripe refund' : 'Review Stripe dispute',
        'Review the Stripe record before changing Facebook or website access.',
        event.id
      );
      return { handled: true };
    }

    default:
      return { handled: false, reason: `Unhandled event type: ${event.type}` };
  }
}

function createStripeWebhookHandler({ stripe, supabase, webhookSecret }) {
  if (!stripe || !supabase || !webhookSecret) {
    throw new Error('stripe, supabase, and webhookSecret are required');
  }

  return async function stripeWebhookHandler(req, res) {
    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        req.headers['stripe-signature'],
        webhookSecret
      );
    } catch (error) {
      return res.status(400).send(`Webhook signature verification failed: ${error.message}`);
    }

    const { data: existing, error: lookupError } = await supabase
      .from('webhook_events')
      .select('id,processed_at')
      .eq('provider', 'stripe')
      .eq('event_id', event.id)
      .maybeSingle();

    if (lookupError) return res.status(500).json({ error: 'Webhook lookup failed' });
    if (existing?.processed_at) return res.json({ received: true, duplicate: true });

    if (!existing) {
      const { error: insertError } = await supabase.from('webhook_events').insert({
        provider: 'stripe',
        event_id: event.id,
        event_type: event.type,
        livemode: Boolean(event.livemode),
        payload: event
      });
      if (insertError) return res.status(500).json({ error: 'Webhook storage failed' });
    }

    try {
      const result = await handleStripeEvent({ stripe, supabase, event });
      const { error: updateError } = await supabase
        .from('webhook_events')
        .update({ processed_at: new Date().toISOString(), processing_error: null })
        .eq('provider', 'stripe')
        .eq('event_id', event.id);
      if (updateError) throw updateError;
      return res.json({ received: true, ...result });
    } catch (error) {
      await supabase
        .from('webhook_events')
        .update({ processing_error: error.message })
        .eq('provider', 'stripe')
        .eq('event_id', event.id);
      return res.status(500).json({ error: 'Webhook processing failed' });
    }
  };
}

module.exports = {
  createStripeWebhookHandler,
  handleStripeEvent,
  normalizeEmail,
  subscriptionAccessTier
};
