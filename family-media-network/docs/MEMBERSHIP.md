# Membership — tiered access status and launch plan

Integrated 2026-12-10 from the Family Media Network buildout pack
(prepared 2026-12-09). This document records what is live, what is only
code in the repository, and what still needs account-level setup before
anyone can join or pay.

## What is live now

- `/membership/` — public membership landing page. It explains the three
  tiers (Main Group free; Exclusive as a one-time
donation of $10 or more to support the project for lifetime access
when checkout opens ($10 minimum, give more if you can; no recurring
charge — model updated 2026-12-11, superseding the earlier monthly price);
  Family & Advocates free verified). Paid checkout is **disabled** and
  the family invite-code form is **disabled**. Preview likes, comments,
  shares, and uploads work on the page only; nothing is saved, sent, or
  published.
- `/media-vault/` — locked preview of the planned Media Vault &
  Trackers. Sign-in is **not connected** and no member-only content is
  published on the page. It is marked `noindex`.
- Emergency help, helplines, rights information, public reports, and
  public letters stay free on the public hub. Membership does not buy
  legal advice, a private intake service, or emergency help.

## What is in the repository but not connected

- `db/database-schema.sql` — PostgreSQL schema for members, plans,
  one-time donations, hashed family invites/redemptions, access grants,
  Facebook group memberships, webhook events, automation tasks, and
  audit history. The Exclusive plan seed is a 1000-cent minimum, one-time, and stays
  inactive until Stripe IDs exist. Family invite codes are stored only
  as hashes, never as raw codes.
- `db/supabase-auth-schema.sql` — Supabase Auth layer: `profiles` with
  `access_tier` (`free`, `lifetime_member`, `family_vip`),
  `media_items`, and row-level security. Run after
  `db/database-schema.sql` in the same database.
- `src/services/stripe-webhook-handler.js` — Express-style Stripe
  webhook handler with signature verification, webhook idempotency,
  member/donation/profile updates, and manual Facebook
  approval/removal task creation. It is **not wired to a route** and
  the `stripe` / `@supabase/supabase-js` packages are not installed
  yet; clients are injected so the logic can be unit-tested.
- `.env.example` — names only, no values, for the planned Stripe and
  Supabase configuration.

Neither SQL file has been run against a live database, and the webhook
handler has not been deployed or live-tested.

## Operating rules that must not change

- Facebook Group approval/removal is **manual**. Meta removed the
  relevant Groups API access in 2024 and LaunchPass does not connect
  to Facebook Groups. Automation records the member and creates an
  admin task; an admin matches the checkout email or family code in
  the screening answer and approves or removes by hand.
- Exclusive is one-time, not a subscription: no renewals, grace
  process, or cancellation period. The webhook grants lifetime access
  only for a paid USD checkout of at least 1000 cents; anything below
  the minimum goes to manual review without access. Lifetime means
  member access while the project and group operate and rules are
  followed. Access can be removed for rule violations, including
  sharing member-only content outside the group. Refunds and disputes
  create a manual-review task; a confirmed refund or chargeback may
  revoke access.
- Do not claim donations are tax-deductible, or nonprofit/501(c)(3)
  or charity status, unless Orris confirms that status with records.
  Public copy makes no tax claim.
- Welcome emails must not contain passwords or unprotected secret
  links.
- Member-only content must be enforced by Supabase row-level security
  and private storage. An unlisted static URL is not access control,
  and a website redirect is only user experience.
- Never commit secrets, member lists, raw family codes, or private
  media to this repository.

## Environment variables (names only)

Server-only, set in the deployment provider — never in the repo:

```text
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

Browser-safe only after Supabase RLS is applied and tested:

```text
SUPABASE_ANON_KEY
```

Public configuration, added only after the test payment passes:

```text
STRIPE_PAYMENT_LINK
```

## Launch checklist (account steps still required)

1. Confirm Stripe is activated for live payments in the Stripe
   dashboard.
2. Create a one-time donation Payment Link where the customer chooses
   the amount, configured and tested with a $10 minimum ("$10 minimum,
   give more if you can"); if the Stripe account's Payment Link options
   cannot enforce that minimum, stop and choose another Stripe checkout
   setup before launch. Require the buyer's email at checkout. Do not
   create a recurring price.
3. Create the Supabase project; apply `db/database-schema.sql`, then
   `db/supabase-auth-schema.sql`.
4. Install `stripe` and `@supabase/supabase-js`; wire
   `src/services/stripe-webhook-handler.js` behind a raw-body route
   (for example `POST /api/stripe/webhook`) with server-only secrets
   in the deployment environment.
5. Build the family-code verification endpoint against hashed codes
   with rate limits; only then enable the family-code form.
6. Confirm/create the private Exclusive Facebook group, its screening
   questions (exact checkout email; family code/member ID;
   no-redistribution agreement), and rules.
7. Put the tested Payment Link on `/membership/` and enable checkout.
8. Run the test matrix before announcing: $10 checkout grants lifetime
   access with no expiry, above-$10 checkout, below-$10 attempt rejected
   or held for manual review without access, duplicate webhook delivery,
   screening-email mismatch held for review, family invite redeemed once
   (second use rejected), refund and dispute manual-review tasks,
   rule-violation removal, banned member rejoin declined.
9. Announce in the Main Group only after every test passes.

Until step 8 passes, the public copy must keep saying checkout is not
open and the vault is a locked preview.

## Facebook-style website theme

The December 9 standalone deep-purple glass dashboard/Facebook-group design is now the shared theme for `/membership/` and the locked `/media-vault/`: top bar, cover and profile header, section tabs, shortcuts, pinned status announcement, real project-update feed cards, sidebars, and planned rules. Like, comment, composer, and upload previews are page-only and are not sent or stored; Share uses only the public membership URL. This visual integration does not connect Stripe or Supabase, create the private group, or enable checkout, sign-in, or family-code verification.
