# Family Media Network

Family Media Network is a public advocacy and resource website focused on safety, rights, reporting routes, and accountability in NYC Safe Haven and transitional shelters.

**Live site:** https://orris0.vercel.app/

## Production layout

This project lives inside the `orris0/orris0` repository. Production currently deploys from the `master` branch through the root Vercel project. The root Express app serves the public files in `family-media-network/public/`.

The Express app in this folder is also kept runnable on its own for local development and for a possible future separate deployment. Do not change public paths without checking the root server, Vercel routing, and every live link that depends on them.

## Project structure

```text
family-media-network/
├── api/                  # Serverless entry point for this folder's Express app
├── data/                 # Public, verified structured data only
├── db/                   # Membership SQL schemas; not yet applied live
├── docs/                 # Architecture, deployment, safety, and release guidance
├── public/               # Production web pages and static assets
│   ├── assets/
│   │   ├── css/
│   │   ├── images/
│   │   └── js/
│   ├── know-your-rights/
│   ├── media-vault/      # Locked preview; sign-in not connected
│   ├── membership/       # Public tiers page; checkout disabled
│   ├── oversight/
│   ├── products/
│   └── registries/
├── scripts/              # Maintainer verification tools
├── src/                  # Boundaries for future server-side modules
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   └── utils/
├── tests/                # Automated structure and safety checks
├── .env.example          # Documented environment variable names; no secrets
├── package.json
├── server.js             # Standalone Express entry point
└── vercel.json
```

## Local development

Requirements: Node.js 18 or newer.

```bash
cd family-media-network
npm install
npm run dev
```

Then open the local address printed by the server.

## Verification

Run these before pushing production changes:

```bash
npm run check
npm test
node scripts/check-production.js
```

`npm run verify` runs the full sequence.

## Current production limits

These limits are intentional and must stay visible in public copy until the underlying systems exist:

- The home-page intake form is not active and does not send or store messages.
- The oversight report form saves only in the visitor's browser.
- Online giving is not active until a real payment link replaces every placeholder and a small test payment passes.
- Membership checkout and family-code verification on `/membership/` are disabled until Stripe activation, the one-time $10-or-more lifetime-donation Payment Link, the Supabase backend, and paid/family tests are confirmed (see `docs/MEMBERSHIP.md`).
- `/media-vault/` is a locked preview only; sign-in is not connected and no member-only content is published there.
- Uploads handled by the root `/api/report` route do not persist on Vercel serverless storage.
- Survivor reports, personal contact details, evidence files, and other sensitive records must never be committed to this repository.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Content and safety](docs/CONTENT_AND_SAFETY.md)
- [Production checklist](docs/PRODUCTION_CHECKLIST.md)
- [Membership status and launch plan](docs/MEMBERSHIP.md)
- [Facebook advocacy group and website integration](docs/FACEBOOK_WEBSITE_INTEGRATION.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)

