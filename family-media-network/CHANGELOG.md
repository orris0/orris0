# Changelog

## Unreleased

- Changed Exclusive membership pricing (2026-12-11) from $10/month to a one-time donation of $10 or more to support the project for lifetime access when checkout opens. Updated home, membership, Media Vault, READMEs, docs, donation schema, Stripe webhook handler, and tests. Checkout remains disabled; Stripe, Supabase, and the private group are not connected, and no tax-deductible or nonprofit claim is made.

- Combined the Family Media Network Dashboard v3.5 deep-purple glass theme and features into the home page: light/dark toggle, verified site counts (5 shelter sites, 15 oversight records, 3 membership tiers, 9 feed cards), All Feeds/Projects/Resources/Updates filters, live search, section filter and counter, and real project/resource cards. Demo photos, people, member/storage counts and cloud capacity were not published; uploads remain inactive and likes are page-only.

- Made StretchTek Bermuda clearly discoverable from the home page: main/mobile navigation link and a Featured Project card with actual photo directly below the hero, linking to the page and visual guide. Crisis and help prominence unchanged. Corrected hero wording from “collects accounts” to documented accounts and stated forms do not send or store accounts.

- Added a Live Install visual guide to `/stretchtek-bermuda/`: annotated hotspots on the actual Instagram video still, feature cards, what-to-look-for checklist, photo enlargement, and clear links back to the Family Media Network home page. Caption, date, location and before-photo limits stay stated.

- Added `/stretchtek-bermuda/`, the StretchTek Bermuda stretch-ceiling featured project (published with permission), with Facebook-style theme, actual Instagram photos embedded as data URIs, interactive Finish Studio, and a copyable enquiry builder that does not submit anything. Linked from the home page and membership hub without changing emergency or rights prominence.

- Brought the December 9 Facebook-style deep-purple glass theme fully into `/membership/` and `/media-vault/`: top bar, cover/profile header, section tabs, community shortcuts, pinned announcement, page-only composer/feed interactions, sidebars, and planned group rules. Feed cards are real project updates; checkout, sign-in, and family-code verification remain disabled and no private-group link or member content is published.

- Aligned the repository README and architecture documentation with the Facebook advocacy group and website integration: verified public Page and HTML5 group links, planned private membership group status, disabled checkout/sign-in, and a dedicated integration map. No production code or routes were moved.

- Integrated the membership buildout pack: public `/membership/` tiers page with checkout and family-code verification disabled, locked `/media-vault/` preview with no member content, membership SQL schemas under `db/`, an unwired Stripe webhook handler under `src/services/`, membership launch documentation, and honesty checks in the production checker and tests. No payments, sign-in, or gated access are active.

- Added a professional production structure with architecture, deployment, content-safety, and release documentation.
- Added environment and ignore-file guardrails.
- Added automated production-structure checks and tests.
- Corrected the project README to describe the current Vercel production path and known form/payment limits.

## 1.1.0 — 2026-12-09

- Established the production project structure without changing public routes.

