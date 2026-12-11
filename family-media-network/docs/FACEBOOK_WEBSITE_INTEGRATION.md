# Facebook advocacy group and website integration

Status checked 2026-12-10. This is the operating map for how the public
website, Facebook Page, related public group, and planned private
membership group fit together. It records verified status only; a planned
surface is not described as live.

## Surfaces

| Surface | Role | Verified status |
| --- | --- | --- |
| https://orris0.vercel.app/ | Free public hub: resources, rights, reports, letters, helplines | Live |
| https://orris0.vercel.app/oversight/ | Shelter oversight dashboard, records, dossiers, letters, helplines | Live; report/pledge forms are browser-only |
| https://orris0.vercel.app/membership/ | Main Free, Exclusive $10-or-more one-time lifetime donation, Family & Advocates tiers | Live; checkout and family-code verification disabled |
| https://orris0.vercel.app/media-vault/ | Planned member archives and trackers | Locked `noindex` preview; sign-in not connected, no member content |
| https://www.facebook.com/familymedianetwork | Public Family-media-network & community hub Page | Public contact email saved 2026-12-10; website, action button, About, and cleaned-up bio still pending |
| https://facebook.com/groups/749574875706084/ | Related HTML5 Event Development & web design public group | Existing related group; prepared fix pack/cover not verified as applied |
| Family Media Network — Exclusive Members | Planned private, visible membership group | Not verified as created; publish no link until an admin confirms it |

The Archive of Accountability group is separate. Do not rename or reuse it
as the membership group.

## How the pieces connect

```text
Facebook Page and public group
  -> free public website and oversight resources

Membership page (checkout disabled today)
  -> future Stripe Payment Link or verified family access
  -> future Supabase member record
  -> manual admin approval queue
  -> future private Facebook group
  -> future row-level-security-protected Media Vault
```

The website must never treat an unlisted static URL, a redirect, or a
Facebook group link as access control. Member-only web content requires
authenticated access, row-level security, and private storage.

## Tiers and screening

- **Main Free:** public updates and resources.
- **Exclusive:** one-time donation of $10 or more to support the project
  for lifetime access when checkout opens ($10 minimum, give more if you
  can; no recurring charge). Lifetime means access while the project and
  group operate and rules are followed.
- **Family & Advocates:** free after verification.

Planned private-group screening asks for:

1. The exact checkout email, or a member ID/verification code for Family &
   Advocate members.
2. `YES` to the rule against sharing member-only posts, links, files,
   screenshots, or access outside the group.
3. Member type: Exclusive member, family member, advocate, resident,
   supporter, or other.

Do not ask for shelter room details, medical information, immigration
status, legal case details, passwords, or payment-card information in
screening answers.

An admin matches the answer to an active member record and approves or
declines by hand. Facebook approval/removal is not officially automatic
through Stripe, Supabase, Zapier, Make, or bridge tools.

## Code boundaries

- `public/membership/` — public tiers and launch-status copy.
- `public/media-vault/` — locked preview only.
- `db/database-schema.sql` — members, one-time donations, hashed family
  invites, access grants, Facebook memberships, webhook events, admin
  tasks, and audit history. Not applied live.
- `db/supabase-auth-schema.sql` — profiles, access tiers, media items, and
  row-level security. Not applied live.
- `src/services/stripe-webhook-handler.js` — signature verification,
  idempotency, member updates, and manual Facebook task creation. Not wired
  to a production route.
- `docs/MEMBERSHIP.md` — launch checklist and environment variable names.
- `tests/` and `scripts/check-production.js` — safety and structure checks.

No production code was moved for this documentation alignment. The root
Vercel project still deploys `master`, and the root Express app still serves
`family-media-network/public/`.

## Safety rules

- Emergency help, helplines, rights information, public reports, and public
  letters stay free.
- Membership does not provide legal advice, confidential intake, or
  emergency assistance.
- Accounts are allegations, not findings of fact; operators have a standing
  right of reply.
- Family invite codes are stored only as hashes.
- Exclusive is not a subscription: no renewals or grace period. Access
  can be removed for rule violations or sharing member-only content, and
  a refund or chargeback may revoke it. No tax-deductible or nonprofit
  claim is made unless that status is confirmed with records.
- Welcome emails contain no passwords or unprotected secret links.
- Never commit secrets, member lists, raw codes, survivor records, evidence,
  or private media.

## Remaining launch work

1. Finish the Facebook Page website link, Learn More action button, About
   text, cleaned-up bio, and category; verify by readback.
2. Confirm Stripe live-payment activation and create/test the one-time
   customer-chooses-amount donation Payment Link with its $10 minimum
   enforced.
3. Create Supabase, apply schemas, wire the webhook and family-code
   verification with server-only secrets.
4. Create/confirm the private Exclusive Members group, screening questions,
   rules, and admin settings.
5. Pass $10, above-$10, below-minimum, family, duplicate-webhook, refund/
   dispute review, and rule-violation removal tests before enabling
   checkout or announcing launch.

## Facebook-style website theme

The December 9 standalone deep-purple glass dashboard/Facebook-group design is now the shared theme for `/membership/` and the locked `/media-vault/`: top bar, cover and profile header, section tabs, shortcuts, pinned status announcement, real project-update feed cards, sidebars, and planned rules. Like, comment, composer, and upload previews are page-only and are not sent or stored; Share uses only the public membership URL. This visual integration does not connect Stripe or Supabase, create the private group, or enable checkout, sign-in, or family-code verification.
