# Family Media Network

An advocacy, documentation, and resource platform for people navigating New York City's Safe Haven and transitional shelter systems — including **The Kelly Safe Haven**, **The Andrews**, **The Travellers Hotel**, **BRC Transitional Shelter — 25th Street**, **Breaking Ground**, and related facilities. It is the public home of **R.A.S.T.A. (Responsible Americans Spreading Truthful Activism)** and **The Shelter Justice Project**.

The platform amplifies survivor voices, supports public accountability, and shares plain-language rights information, helplines, public reports, and letters anyone can send.

> Accounts published here are allegations, not findings of fact. Operators have a standing right of reply. This project does not provide legal advice, confidential intake, or emergency assistance. Call 911 in immediate danger.

**Live website:** https://orris0.vercel.app/

---

## 🌐 Website and Facebook integration

The website is the public record and resource hub. Facebook is the community layer. Paid or verified membership, when it opens, will connect the two through member records and manual admin approval — not through an unlisted URL or automatic Facebook approval.

| Surface | Status |
| --- | --- |
| [Public website](https://orris0.vercel.app/) | Live. Emergency help, helplines, rights information, public reports, and public letters stay free. |
| [Shelter Oversight](https://orris0.vercel.app/oversight/) | Live public dashboard, records, dossiers, letters, and helplines. Its report and pledge forms save only in the visitor's browser. |
| [Membership Hub](https://orris0.vercel.app/membership/) | Live tiers page. Checkout and family-code verification are disabled. |
| [Media Vault & Trackers](https://orris0.vercel.app/media-vault/) | Locked `noindex` preview. Sign-in is not connected and no member-only content is published there. |
| [Family-media-network & community hub on Facebook](https://www.facebook.com/familymedianetwork) | Public Page. As of 2026-12-10, the public contact email is saved; the website link, action button, About text, and cleaned-up bio still need to be finished in Facebook. |
| [HTML5 Event Development & web design](https://facebook.com/groups/749574875706084/) | Related public developer/community group for HTML5, web design, and app-development collaboration. A prepared fix pack and cover have not been verified as applied. |
| Family Media Network — Exclusive Members | Planned private, visible Facebook group. It has **not** been verified as created, so no group link is published here yet. |

The separate Archive of Accountability group is not the membership group and is not renamed or reused for this integration.

Full operating map: [Facebook advocacy group and website integration](family-media-network/docs/FACEBOOK_WEBSITE_INTEGRATION.md).

### Membership tiers

1. **Main Free** — public updates, reports, rights, letters, helplines, and preview material.
2. **Exclusive — one-time donation of $10 or more for lifetime access when checkout opens** ($10 minimum, give more if you can; no recurring charge) — planned private subgroup, media archives, trackers, and member tools.
3. **Family & Advocates — free verified** — planned verified access for family members and key advocates.

Checkout, family-code verification, and member sign-in remain disabled until Stripe live-payment activation is confirmed, the one-time $10-or-more donation Payment Link is created, its $10 minimum configured, and test-paid, Supabase/member records are connected, the private Facebook group is confirmed, and the paid/family test matrix passes. See [Membership status and launch plan](family-media-network/docs/MEMBERSHIP.md).

Facebook approval and removal stay manual: an admin matches the exact checkout email, member ID, or verification code in the screening answer to an active member record. Family codes are stored only as hashes. Lifetime means member access while the project and group operate and rules are followed; access can be removed for rule violations or sharing member-only content, and a refund or chargeback may revoke it. Welcome emails must not contain passwords or unprotected secret links.

### Related projects

- [Creating-a-website](https://github.com/orris0/Creating-a-website) — web design fundamentals and HTML5 project templates
- [academicpages.github.io](https://github.com/orris0/academicpages.github.io) — professional profile, portfolio, and teaching site
- [jquery-novice-to-ninja](https://github.com/orris0/jquery-novice-to-ninja) — interactive JavaScript and jQuery learning material
- [css-secrets](https://github.com/orris0/css-secrets) — CSS layout and styling techniques

---

## 📌 Project objectives

- **Document conditions and accounts:** maintain a visible public record of reported conditions and structural concerns at specific NYC sites, clearly framed as allegations with a right of reply.
- **Know-your-rights advocacy:** share plain-language rights information and direct help contacts so residents can understand their options.
- **Public accountability:** provide public letters and routes to city officials and advocacy organizations.
- **Community media:** help residents, family members, and advocates learn digital media and tell their own stories.

---

## 🛠️ Production architecture

```text
Visitor
  -> https://orris0.vercel.app/
  -> root Vercel project (production branch: master)
  -> repository-root api/index.js
  -> repository-root server.js
  -> family-media-network/public/

Facebook Page / public HTML5 group
  -> link to the free public website

Planned membership (not connected)
  Stripe Payment Link -> webhook -> Supabase member records
  -> manual admin queue -> private Facebook group approval
  -> row-level security + private storage for member content
```

This repository also contains the Practical HTML5 Projects archive and historical web-development exercises at the root. They are preserved as learning material; they are not the Family Media Network production application. The canonical production project is [`family-media-network/`](family-media-network/).

### Repository structure

```text
orris0/
├── api/                         # Root Vercel serverless entry point
├── server.js                    # Root Express app serving production routes
├── family-media-network/        # Canonical Family Media Network project
│   ├── api/                     # Standalone app serverless entry point
│   ├── data/                    # Public, verified structured data only
│   ├── db/                      # Membership SQL schemas; not applied live
│   ├── docs/                    # Architecture, Facebook integration, safety, launch
│   ├── public/                  # Production pages and static assets
│   │   ├── know-your-rights/
│   │   ├── media-vault/         # Locked preview; sign-in not connected
│   │   ├── membership/          # Tiers page; checkout disabled
│   │   ├── oversight/
│   │   ├── products/
│   │   └── registries/
│   ├── scripts/                 # Maintainer verification tools
│   ├── src/                     # Server-side module boundaries
│   │   └── services/            # Includes unwired Stripe webhook handler
│   ├── tests/                   # Structure and safety checks
│   ├── .env.example             # Variable names only; no secrets
│   ├── package.json
│   ├── server.js                # Standalone local Express entry point
│   └── vercel.json
├── Practical HTML5 Projects/    # Historical learning archive
├── content/                     # Hub content entries
├── docs/                        # Repository documentation site material
├── contributing.md
├── LICENSE
├── LICENSE.txt
└── README.md
```

The membership database/Supabase schemas and Stripe webhook handler are backend-ready code in the repository, but they are **not connected**: no SQL has been run against a live database, the webhook is not wired to a production route, and no payments or member sign-in are active. The integration tests passed 12/12 when the membership buildout was added on 2026-12-10.

---

## 🚀 Local development

Requirements: Node.js 18 or newer.

```bash
git clone https://github.com/orris0/orris0.git
cd orris0/family-media-network
npm install
npm run dev
```

Then open the local address printed by the server.

Before pushing production changes:

```bash
npm run verify
```

Never commit secrets, member lists, raw family codes, survivor records, evidence files, or private media. Environment variable names are documented in `family-media-network/.env.example`; values belong only in the deployment provider.

---

## 📚 Learning and contributing

Foundational references for the learning archive include *Creating a Website: The Missing Manual*, *Practical HTML5 Projects*, *CSS Secrets*, and *jQuery: Novice to Ninja*.

Contributions are welcome through a fork, a focused branch, descriptive commits, and a pull request. Preserve public routes, safety wording, and the production limits documented in [`family-media-network/README.md`](family-media-network/README.md). Discuss web-development work in the [HTML5 Event Development & web design](https://facebook.com/groups/749574875706084/) group.

## ⚖️ Safety notice

The home-page intake form is inactive and does not send or store messages. Oversight report and pledge forms save only in the visitor's browser. Uploads handled by the root `/api/report` route do not persist on Vercel serverless storage. Do not submit sensitive personal information through a form unless its production behavior has been verified and clearly documented.

## 📞 Support and resources

- [GitHub Issues](https://github.com/orris0/orris0/issues)
- [Facebook Page](https://www.facebook.com/familymedianetwork)
- [Family Media Network documentation](family-media-network/docs/FACEBOOK_WEBSITE_INTEGRATION.md)

**Last updated:** December 10, 2026
