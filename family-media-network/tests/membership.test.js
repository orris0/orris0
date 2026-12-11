'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const test = require('node:test');

const projectRoot = path.resolve(__dirname, '..');
const {
  createStripeWebhookHandler,
  handleStripeEvent,
  normalizeEmail,
  subscriptionAccessTier
} = require('../src/services/stripe-webhook-handler');

// Minimal Supabase query-builder mock. Records every call so tests can
// assert what the handler would write, without a live database.
function mockSupabase({ existingWebhook = null } = {}) {
  const calls = [];
  function builder(table) {
    const state = { table, op: null, payload: null };
    const chain = {
      upsert(payload, options) {
        state.op = 'upsert';
        state.payload = payload;
        calls.push({ table, op: 'upsert', payload, options });
        return chain;
      },
      insert(payload) {
        state.op = 'insert';
        state.payload = payload;
        calls.push({ table, op: 'insert', payload });
        return chain;
      },
      update(payload) {
        state.op = 'update';
        state.payload = payload;
        calls.push({ table, op: 'update', payload });
        return chain;
      },
      select() { return chain; },
      eq() { return chain; },
      async single() {
        return {
          data: { id: 'member-1', email_normalized: state.payload.email, tier: state.payload.tier, status: state.payload.status },
          error: null
        };
      },
      async maybeSingle() {
        return { data: existingWebhook, error: null };
      },
      then(resolve) {
        resolve({ data: null, error: null });
      }
    };
    return chain;
  }
  return { calls, from: builder };
}

const mockStripe = {
  subscriptions: {
    async retrieve(id) {
      return {
        id,
        customer: 'cus_1',
        status: 'active',
        current_period_start: 1796000000,
        current_period_end: 1798600000,
        cancel_at_period_end: false,
        canceled_at: null
      };
    }
  },
  customers: {
    async retrieve() { return { email: 'Member@Example.com' }; }
  },
  webhooks: {
    constructEvent(body) { return JSON.parse(body); }
  }
};

test('email normalization and access-tier mapping', () => {
  assert.equal(normalizeEmail('  Member@Example.COM '), 'member@example.com');
  assert.equal(subscriptionAccessTier('active'), 'paid_subscriber');
  assert.equal(subscriptionAccessTier('trialing'), 'paid_subscriber');
  // Past due keeps access during the grace process.
  assert.equal(subscriptionAccessTier('past_due'), 'paid_subscriber');
  assert.equal(subscriptionAccessTier('canceled'), 'free');
  assert.equal(subscriptionAccessTier('unpaid'), 'free');
});

test('checkout completion records the member and queues manual Facebook approval', async () => {
  const supabase = mockSupabase();
  const result = await handleStripeEvent({
    stripe: mockStripe,
    supabase,
    event: {
      id: 'evt_1',
      type: 'checkout.session.completed',
      data: { object: { id: 'cs_1', customer_details: { email: 'Member@Example.com' }, subscription: 'sub_1' } }
    }
  });
  assert.equal(result.handled, true);
  const memberUpsert = supabase.calls.find((c) => c.table === 'members' && c.op === 'upsert');
  assert.equal(memberUpsert.payload.tier, 'exclusive');
  const profileUpdate = supabase.calls.find((c) => c.table === 'profiles' && c.op === 'update');
  assert.equal(profileUpdate.payload.access_tier, 'paid_subscriber');
  const task = supabase.calls.find((c) => c.table === 'automation_tasks' && c.op === 'insert');
  assert.equal(task.payload.kind, 'approve_facebook_member');
});

test('failed payment starts the grace process instead of canceling access', async () => {
  const supabase = mockSupabase();
  await handleStripeEvent({
    stripe: mockStripe,
    supabase,
    event: {
      id: 'evt_2',
      type: 'invoice.payment_failed',
      data: { object: { customer: 'cus_1', customer_email: null } }
    }
  });
  const memberUpsert = supabase.calls.find((c) => c.table === 'members' && c.op === 'upsert');
  assert.equal(memberUpsert.payload.tier, 'exclusive');
  assert.equal(memberUpsert.payload.status, 'active');
  assert.ok(!supabase.calls.some((c) => c.table === 'profiles' && c.payload.access_tier === 'free'));
  const task = supabase.calls.find((c) => c.table === 'automation_tasks' && c.op === 'insert');
  assert.equal(task.payload.kind, 'send_payment_issue_email');
});

test('subscription deletion downgrades access and queues manual Facebook removal', async () => {
  const supabase = mockSupabase();
  await handleStripeEvent({
    stripe: mockStripe,
    supabase,
    event: {
      id: 'evt_3',
      type: 'customer.subscription.deleted',
      data: {
        object: {
          id: 'sub_1',
          customer: 'cus_1',
          status: 'canceled',
          current_period_start: 1796000000,
          current_period_end: 1798600000,
          cancel_at_period_end: false,
          canceled_at: 1798600000
        }
      }
    }
  });
  const profileUpdate = supabase.calls.find((c) => c.table === 'profiles' && c.op === 'update');
  assert.equal(profileUpdate.payload.access_tier, 'free');
  const task = supabase.calls.find((c) => c.table === 'automation_tasks' && c.op === 'insert');
  assert.equal(task.payload.kind, 'remove_facebook_member');
});

test('duplicate webhook delivery is acknowledged without reprocessing', async () => {
  const supabase = mockSupabase({ existingWebhook: { id: 'wh-1', processed_at: '2026-12-10T00:00:00Z' } });
  const handler = createStripeWebhookHandler({ stripe: mockStripe, supabase, webhookSecret: 'test-only' });
  let status = 200;
  let body = null;
  const res = {
    status(code) { status = code; return res; },
    json(payload) { body = payload; return res; },
    send(payload) { body = payload; return res; }
  };
  await handler(
    { body: JSON.stringify({ id: 'evt_dup', type: 'checkout.session.completed', data: { object: {} } }), headers: { 'stripe-signature': 'sig' } },
    res
  );
  assert.equal(status, 200);
  assert.equal(body.duplicate, true);
  assert.ok(!supabase.calls.some((c) => c.table === 'members'));
});

test('public membership pages stay honest while launch is blocked', () => {
  const membership = fs.readFileSync(path.join(projectRoot, 'public/membership/index.html'), 'utf8');
  assert.match(membership, /paid checkout is not open yet/);
  assert.match(membership, /id="exclusive-button"[^>]*aria-disabled="true"/);
  assert.doesNotMatch(membership, /data-stripe-link="https:/);
  assert.match(membership, /id="family-code"[^>]*disabled/);
  assert.match(membership, /Emergency help, helplines, rights, public reports, and letters stay free/);
  // Facebook-style theme/features from the Dec 9 standalone, with real
  // project updates and no invented group, people, counts, or posts.
  assert.match(membership, /Pinned announcement/);
  assert.match(membership, /Community shortcuts/);
  assert.match(membership, /facebook\.com\/groups\/749574875706084/);
  assert.match(membership, /private Exclusive Members group has not been verified as created/);
  assert.match(membership, /Page-only preview/);
  assert.doesNotMatch(membership, /1,248|12 members/);

  const vault = fs.readFileSync(path.join(projectRoot, 'public/media-vault/index.html'), 'utf8');
  assert.match(vault, /sign-in is not connected yet/);
  assert.match(vault, /no member content is published/);
  assert.match(vault, /name="robots" content="noindex, nofollow"/);
  assert.match(vault, /Locked preview/);
  assert.match(vault, /Stripe and Supabase are not connected/);
});

test('schemas hash family codes and enforce row-level security', () => {
  const schema = fs.readFileSync(path.join(projectRoot, 'db/database-schema.sql'), 'utf8');
  assert.match(schema, /code_hash TEXT NOT NULL UNIQUE/);
  assert.doesNotMatch(schema, /invite_code TEXT/);
  assert.match(schema, /'exclusive-monthly'.*1000, 'month', false/);

  const auth = fs.readFileSync(path.join(projectRoot, 'db/supabase-auth-schema.sql'), 'utf8');
  assert.match(auth, /ALTER TABLE profiles ENABLE ROW LEVEL SECURITY/);
  assert.match(auth, /ALTER TABLE media_items ENABLE ROW LEVEL SECURITY/);
});

test('env example lists membership names with no values', () => {
  const env = fs.readFileSync(path.join(projectRoot, '.env.example'), 'utf8');
  for (const name of ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_ANON_KEY']) {
    assert.match(env, new RegExp(`^${name}=$`, 'm'));
  }
});
