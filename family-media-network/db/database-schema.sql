-- Family Media Network tiered-access schema
-- Target: PostgreSQL 15+ (Supabase, Neon, RDS, or another managed Postgres)
-- Prepared: 2026-12-09
--
-- Purpose:
--   Track free, paid Exclusive, and free Family & Advocate access across
--   Stripe, the website, and manually administered Facebook Groups.
--
-- Security:
--   * Never store card numbers or raw family invite codes.
--   * Store invite codes as SHA-256 hashes (or stronger password hashes).
--   * Keep this database private; it contains member contact information.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE member_tier AS ENUM ('free', 'exclusive', 'family_advocate');
CREATE TYPE member_status AS ENUM ('active', 'pending', 'lapsed', 'removed', 'banned');
CREATE TYPE donation_status AS ENUM ('paid', 'refunded', 'disputed', 'revoked');
CREATE TYPE access_source AS ENUM ('donation', 'family_invite', 'manual', 'complimentary');
CREATE TYPE group_kind AS ENUM ('main', 'exclusive');
CREATE TYPE group_membership_status AS ENUM ('requested', 'approved', 'removed', 'declined', 'banned');
CREATE TYPE task_kind AS ENUM (
  'approve_facebook_member', 'remove_facebook_member',
  'send_welcome_email', 'send_payment_issue_email',
  'review_family_invite', 'manual_review'
);
CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled', 'failed');

CREATE TABLE members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  email_normalized TEXT GENERATED ALWAYS AS (lower(btrim(email))) STORED,
  display_name TEXT,
  facebook_name TEXT,
  facebook_profile_url TEXT,
  tier member_tier NOT NULL DEFAULT 'free',
  status member_status NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT members_email_normalized_unique UNIQUE (email_normalized),
  CONSTRAINT members_email_looks_valid CHECK (position('@' IN email) > 1)
);

CREATE TABLE plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tier member_tier NOT NULL,
  amount_cents INTEGER NOT NULL DEFAULT 0 CHECK (amount_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'usd' CHECK (char_length(currency) = 3),
  billing_type TEXT CHECK (billing_type IN ('one_time')), -- amount_cents is the minimum for one-time plans
  stripe_product_id TEXT,
  stripe_price_id TEXT UNIQUE,
  stripe_payment_link_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One-time Exclusive donations: $10 minimum, customer may give more.
-- Lifetime access has no expiry; revoked_at covers rule violations and
-- confirmed refunds/chargebacks after manual review.
CREATE TABLE donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  plan_id UUID REFERENCES plans(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL DEFAULT 'stripe',
  stripe_customer_id TEXT,
  stripe_payment_intent_id TEXT UNIQUE,
  stripe_checkout_session_id TEXT UNIQUE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 1000),
  currency TEXT NOT NULL DEFAULT 'usd' CHECK (char_length(currency) = 3),
  status donation_status NOT NULL DEFAULT 'paid',
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  refunded_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoke_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE family_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  intended_email_normalized TEXT,
  max_uses INTEGER NOT NULL DEFAULT 1 CHECK (max_uses > 0),
  uses INTEGER NOT NULL DEFAULT 0 CHECK (uses >= 0 AND uses <= max_uses),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT family_invites_expiry_after_creation CHECK (
    expires_at IS NULL OR expires_at > created_at
  )
);

CREATE TABLE family_invite_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_id UUID NOT NULL REFERENCES family_invites(id) ON DELETE RESTRICT,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  verified_by TEXT,
  CONSTRAINT family_invite_one_redemption_per_member UNIQUE (invite_id, member_id)
);

CREATE TABLE access_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  resource_code TEXT NOT NULL,
  source access_source NOT NULL,
  donation_id UUID REFERENCES donations(id) ON DELETE RESTRICT,
  family_invite_id UUID REFERENCES family_invites(id) ON DELETE RESTRICT,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoke_reason TEXT,
  CONSTRAINT access_grants_expiry_after_grant CHECK (
    expires_at IS NULL OR expires_at > granted_at
  )
);

CREATE TABLE group_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  group_kind group_kind NOT NULL,
  facebook_group_id TEXT,
  status group_membership_status NOT NULL DEFAULT 'requested',
  screening_email_normalized TEXT,
  screening_code_last4 TEXT,
  requested_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  removed_at TIMESTAMPTZ,
  status_reason TEXT,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT group_memberships_member_group_unique UNIQUE (member_id, group_kind)
);

CREATE TABLE webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'stripe',
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  livemode BOOLEAN NOT NULL DEFAULT false,
  payload JSONB NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  processing_error TEXT,
  CONSTRAINT webhook_events_provider_event_unique UNIQUE (provider, event_id)
);

CREATE TABLE automation_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES members(id) ON DELETE SET NULL,
  kind task_kind NOT NULL,
  status task_status NOT NULL DEFAULT 'pending',
  title TEXT NOT NULL,
  instructions TEXT,
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  completed_by TEXT,
  source_event_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES members(id) ON DELETE SET NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX members_tier_status_idx ON members (tier, status);
CREATE INDEX donations_member_status_idx ON donations (member_id, status);
CREATE INDEX access_grants_member_resource_idx ON access_grants (member_id, resource_code);
CREATE INDEX access_grants_expiry_idx ON access_grants (expires_at) WHERE revoked_at IS NULL;
CREATE INDEX group_memberships_status_idx ON group_memberships (group_kind, status);
CREATE INDEX automation_tasks_pending_idx ON automation_tasks (status, due_at, created_at);
CREATE INDEX webhook_events_unprocessed_idx ON webhook_events (received_at) WHERE processed_at IS NULL;
CREATE INDEX audit_log_member_created_idx ON audit_log (member_id, created_at DESC);

-- Lifetime Exclusive access: a paid one-time donation of at least $10,
-- not refunded/disputed/revoked, while the member remains active.
CREATE VIEW active_exclusive_members AS
SELECT
  m.id AS member_id,
  m.email_normalized,
  m.facebook_name,
  d.stripe_customer_id,
  d.stripe_payment_intent_id,
  d.amount_cents,
  d.status AS donation_status,
  d.paid_at
FROM members m
JOIN donations d ON d.member_id = m.id
WHERE m.status = 'active'
  AND m.tier = 'exclusive'
  AND d.status = 'paid'
  AND d.revoked_at IS NULL;

CREATE VIEW active_family_advocate_members AS
SELECT
  m.id AS member_id,
  m.email_normalized,
  m.facebook_name,
  ag.resource_code,
  ag.expires_at
FROM members m
JOIN access_grants ag ON ag.member_id = m.id
WHERE m.status = 'active'
  AND m.tier = 'family_advocate'
  AND ag.source = 'family_invite'
  AND ag.revoked_at IS NULL
  AND (ag.expires_at IS NULL OR ag.expires_at > now());

CREATE VIEW pending_admin_tasks AS
SELECT
  t.id AS task_id,
  t.kind,
  t.title,
  t.instructions,
  t.due_at,
  t.created_at,
  m.email_normalized,
  m.facebook_name,
  m.tier
FROM automation_tasks t
LEFT JOIN members m ON m.id = t.member_id
WHERE t.status IN ('pending', 'in_progress')
ORDER BY t.due_at NULLS LAST, t.created_at;

-- Seed tiers. Exclusive: one-time donation, 1000-cent minimum, lifetime; inactive until Stripe exists.
INSERT INTO plans (code, name, tier, amount_cents, billing_type, is_active)
VALUES
  ('main-free', 'Main Group — Free', 'free', 0, NULL, true),
  ('exclusive-lifetime', 'Exclusive — Lifetime Supporter', 'exclusive', 1000, 'one_time', false),
  ('family-advocate-free', 'Family & Advocate — Free', 'family_advocate', 0, NULL, true)
ON CONFLICT (code) DO NOTHING;

COMMIT;

-- Approval rule for the Exclusive Facebook group:
--   Approve only when the screening email matches an active_exclusive_members
--   row OR an active_family_advocate_members row, and the member is not
--   removed or banned. Record the decision in group_memberships + audit_log.
