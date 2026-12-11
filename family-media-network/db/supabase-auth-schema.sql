-- Family Media Network Supabase Auth + gated-content layer
-- Run AFTER database-schema.sql in the same Supabase/Postgres database.
-- Prepared 2026-12-09. This does not create a Supabase project or users.

BEGIN;

CREATE TYPE access_tier AS ENUM ('free', 'lifetime_member', 'family_vip');

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  member_id UUID UNIQUE REFERENCES members(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  email_normalized TEXT GENERATED ALWAYS AS (lower(btrim(email))) STORED,
  access_tier access_tier NOT NULL DEFAULT 'free',
  access_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT profiles_email_normalized_unique UNIQUE (email_normalized)
);

CREATE TABLE media_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  item_kind TEXT NOT NULL CHECK (item_kind IN ('archive', 'tracker', 'tool', 'letter', 'resource')),
  required_tier access_tier NOT NULL DEFAULT 'lifetime_member',
  storage_bucket TEXT,
  storage_path TEXT,
  external_url TEXT,
  published_at TIMESTAMPTZ,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT media_items_has_destination CHECK (
    storage_path IS NOT NULL OR external_url IS NOT NULL
  )
);

CREATE OR REPLACE FUNCTION current_access_tier()
RETURNS access_tier
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p.access_expires_at IS NOT NULL AND p.access_expires_at <= now()
      THEN 'free'::access_tier
    ELSE COALESCE(p.access_tier, 'free'::access_tier)
  END
  FROM profiles p
  WHERE p.id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION has_premium_access()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT current_access_tier() IN ('lifetime_member', 'family_vip')
$$;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_items ENABLE ROW LEVEL SECURITY;

-- A signed-in user can read only their own profile. Clients cannot update
-- access_tier; Stripe webhook/service-role code performs tier changes.
CREATE POLICY profiles_select_own
  ON profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Lifetime access has no expiry (access_expires_at stays NULL for it).
-- Premium rows are visible only to lifetime_member/family_vip profiles.
-- Free published resources remain visible to signed-in free users.
CREATE POLICY media_items_select_by_tier
  ON media_items FOR SELECT
  TO authenticated
  USING (
    is_published = true
    AND (
      required_tier = 'free'
      OR has_premium_access()
    )
  );

-- No INSERT/UPDATE/DELETE policies are created for browser clients.
-- Content publishing and access-tier changes must use a trusted server
-- process with the Supabase service-role key kept server-side only.

CREATE INDEX profiles_access_tier_idx ON profiles (access_tier, access_expires_at);
CREATE INDEX media_items_published_kind_idx ON media_items (is_published, item_kind, published_at DESC);

COMMIT;

-- Routing rule for the website:
--   lifetime_member or family_vip -> render Media Vault & Trackers
--   free or logged out  -> redirect to the public join page
-- The redirect is user experience only. RLS above is the data protection.
