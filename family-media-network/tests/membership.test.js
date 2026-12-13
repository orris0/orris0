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
  qualifiesForLifetimeAccess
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
  customers: {
    async retrieve() { return { email: 'Member@Example.com' }; }
  },
  webhooks: {
    constructEvent(body) { return JSON.parse(body); }
  }
};

test('email normalization and lifetime-donation minimum', () => {
  assert.equal(normalizeEmail('  Member@Example.COM '), 'member@example.com');
  assert.equal(qualifiesForLifetimeAccess({ payment_status: 'paid', currency: 'usd', amount_total: 1000 }), true);
  assert.equal(qualifiesForLifetimeAccess({ payment_status: 'paid', currency: 'usd', amount_total: 2500 }), true);
  assert.equal(qualifiesForLifetimeAccess({ payment_status: 'paid', currency: 'usd', amount_total: 999 }), false);
  assert.equal(qualifiesForLifetimeAccess({ payment_status: 'unpaid', currency: 'usd', amount_total: 1000 }), false);
});

test('$10-or-more checkout grants lifetime access and queues manual Facebook approval', async () => {
  const supabase = mockSupabase();
  const result = await handleStripeEvent({
    stripe: mockStripe,
    supabase,
    event: {
      id: 'evt_1',
      type: 'checkout.session.completed',
      data: { object: { id: 'cs_1', customer: 'cus_1', payment_intent: 'pi_1', payment_status: 'paid', currency: 'usd', amount_total: 1500, customer_details: { email: 'Member@Example.com' } } }
    }
  });
  assert.equal(result.accessGranted, true);
  const donation = supabase.calls.find((c) => c.table === 'donations' && c.op === 'upsert');
  assert.equal(donation.payload.amount_cents, 1500);
  const profileUpdate = supabase.calls.find((c) => c.table === 'profiles' && c.op === 'update');
  assert.equal(profileUpdate.payload.access_tier, 'lifetime_member');
  assert.equal(profileUpdate.payload.access_expires_at, null);
  const task = supabase.calls.find((c) => c.table === 'automation_tasks' && c.op === 'insert');
  assert.equal(task.payload.kind, 'approve_facebook_member');
});

test('below-minimum checkout grants no access and goes to manual review', async () => {
  const supabase = mockSupabase();
  const result = await handleStripeEvent({
    stripe: mockStripe, supabase,
    event: { id: 'evt_2', type: 'checkout.session.completed',
      data: { object: { id: 'cs_2', payment_status: 'paid', currency: 'usd', amount_total: 500, customer_details: { email: 'Member@Example.com' } } } }
  });
  assert.equal(result.accessGranted, false);
  assert.ok(!supabase.calls.some((c) => c.table === 'members' || c.table === 'donations' || c.table === 'profiles'));
  assert.equal(supabase.calls.find((c) => c.table === 'automation_tasks').payload.kind, 'manual_review');
});

test('refund creates a manual-review task before any revocation', async () => {
  const supabase = mockSupabase();
  await handleStripeEvent({ stripe: mockStripe, supabase,
    event: { id: 'evt_3', type: 'charge.refunded', data: { object: { id: 'ch_1' } } } });
  const task = supabase.calls.find((c) => c.table === 'automation_tasks');
  assert.equal(task.payload.kind, 'manual_review');
  assert.match(task.payload.instructions, /may revoke lifetime access/);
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
  assert.match(membership, /existing Archive of Accountability group was chosen for membership on December 11, 2026/);
  assert.match(membership, /screening is held until checkout is tested/);
  assert.doesNotMatch(membership, /has not been verified as created/);
  assert.match(membership, /Page-only preview/);
  assert.doesNotMatch(membership, /1,248|12 members/);

  assert.match(membership, /one-time donation of \$10 or more/);
  assert.match(membership, /lifetime access/);
  assert.match(membership, /No monthly subscription/);
  const home = fs.readFileSync(path.join(projectRoot, 'public/index.html'), 'utf8');
  for (const page of [membership, home]) {
    assert.doesNotMatch(page, /\$10\/month|Paid monthly|tax-deductible|501\(c\)/);
  }

  const vault = fs.readFileSync(path.join(projectRoot, 'public/media-vault/index.html'), 'utf8');
  assert.match(vault, /sign-in is not connected yet/);
  assert.match(vault, /no member content is published/);
  assert.match(vault, /name="robots" content="noindex, nofollow"/);
  assert.match(vault, /Locked preview/);
  assert.match(vault, /Stripe and Supabase are not connected/);
  assert.match(vault, /one-time donation of \$10 or more/);
  assert.doesNotMatch(vault, /\$10\/month/);
  assert.match(vault, /existing Archive of Accountability group was chosen/);
  assert.doesNotMatch(vault, /has not been verified as created/);
});

test('schemas hash family codes and enforce row-level security', () => {
  const schema = fs.readFileSync(path.join(projectRoot, 'db/database-schema.sql'), 'utf8');
  assert.match(schema, /code_hash TEXT NOT NULL UNIQUE/);
  assert.doesNotMatch(schema, /invite_code TEXT/);
  assert.match(schema, /'exclusive-lifetime'.*1000, 'one_time', false/);
  assert.match(schema, /amount_cents >= 1000/);
  assert.doesNotMatch(schema, /CREATE TABLE subscriptions/);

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
