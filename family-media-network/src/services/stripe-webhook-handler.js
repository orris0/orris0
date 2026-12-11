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

const EXCLUSIVE_MINIMUM_CENTS = 1000;

// Exclusive is a one-time donation of $10 or more for lifetime access,
// not a subscription. Only a paid USD checkout at or above the minimum
// qualifies; lifetime access has no expiry date.
function qualifiesForLifetimeAccess(session) {
  return session.payment_status === 'paid'
    && String(session.currency || '').toLowerCase() === 'usd'
    && Number(session.amount_total) >= EXCLUSIVE_MINIMUM_CENTS;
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

  // A missing profile is not fatal: the member/donation record is still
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

async function recordDonation(supabase, member, session) {
  const { error } = await supabase.from('donations').upsert(
    {
      member_id: member.id,
      provider: 'stripe',
      stripe_customer_id: session.customer || null,
      stripe_payment_intent_id: session.payment_intent || null,
      stripe_checkout_session_id: session.id,
      amount_cents: Number(session.amount_total),
      currency: String(session.currency).toLowerCase(),
      status: 'paid',
      updated_at: new Date().toISOString()
    },
    { onConflict: 'stripe_checkout_session_id' }
  );
  if (error) throw error;
}

async function handleStripeEvent({ stripe, supabase, event }) {
  const object = event.data.object;

  switch (event.type) {
    case 'checkout.session.completed': {
      const email = object.customer_details?.email || object.customer_email;
      if (!qualifiesForLifetimeAccess(object)) {
        await createAdminTask(
          supabase, null, 'manual_review',
          'Review non-qualifying Stripe checkout',
          'Checkout was unpaid, not USD, or below the $10 Exclusive minimum. No lifetime access was granted.',
          event.id
        );
        return { handled: true, accessGranted: false };
      }
      const member = await upsertMember(supabase, email, 'exclusive', 'active');
      await recordDonation(supabase, member, object);
      await updateProfileAccess(supabase, email, 'lifetime_member', null);
      await createAdminTask(
        supabase,
        member.id,
        'approve_facebook_member',
        'Approve Exclusive Facebook member',
        'Match the Facebook screening email to the Stripe checkout email before approving.',
        event.id
      );
      return { handled: true, accessGranted: true, memberId: member.id };
    }

    case 'charge.refunded':
    case 'charge.dispute.created': {
      await createAdminTask(
        supabase,
        null,
        'manual_review',
        event.type === 'charge.refunded' ? 'Review Stripe refund' : 'Review Stripe dispute',
        'A confirmed refund or chargeback may revoke lifetime access. Review the Stripe record, then revoke the donation/access and remove from the Exclusive group by hand if warranted.',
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
  qualifiesForLifetimeAccess,
  EXCLUSIVE_MINIMUM_CENTS
};
