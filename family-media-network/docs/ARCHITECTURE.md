# Architecture

## Current production path

```text
Visitor
  -> https://orris0.vercel.app/
  -> root Vercel project (production branch: master)
  -> repository-root api/index.js
  -> repository-root server.js
  -> family-media-network/public/
```

The public website is primarily static HTML, CSS, and browser JavaScript. The root Express app serves those files and a small number of API and page routes.

This folder also contains its own `server.js`, `api/index.js`, and `vercel.json`. That standalone app supports local development and preserves the option of a future separate deployment. It is not a second production source of truth while the root Vercel project serves the live domain.

## Ownership boundaries

| Area | Purpose | Production rule |
| --- | --- | --- |
| `public/` | Pages and assets visitors can request | Treat every file as public. Never place private records here. |
| `src/` | Future server-side modules | Move code here only with route-parity checks and tests. |
| `data/` | Public structured reference data | Include source, date, and verification status. |
| `docs/` | Maintainer decisions and operating guidance | Update when behavior or deployment changes. |
| `scripts/` | Repeatable maintainer checks | Scripts must not publish, charge, email, or delete by default. |
| `tests/` | Automated regression checks | Cover structure, safety wording, and critical routes as they are added. |

## Public routes

The production surface includes:

- `/` — Family Media Network home page
- `/oversight/` — shelter-oversight dashboard, records, dossiers, letters, and helplines
- `/know-your-rights/` — rights information and letter routes
- `/registries/` — facility registry placeholder pages
- `/membership/` — public tiers page (Exclusive planned as a one-time donation of $10 or more for lifetime access); checkout and family-code verification disabled
- `/media-vault/` — locked preview; sign-in not connected and no member content
- `/products/digital-creator-resume/` — digital product page
- `/stretchtek-bermuda/` — featured StretchTek Bermuda stretch-ceiling project, published with permission; Instagram photos are embedded as data URIs because snapshot pushes are UTF-8 text only, and the enquiry builder does not submit anything
- `/api/bookshelf` — small JSON endpoint from the root Express app

Route names are public commitments. Preserve them or add redirects before renaming anything.

## Backend limits

There is not yet a production intake, account, membership, evidence-storage, or payment backend for Family Media Network.

Before any of those features is described as live, it needs:

1. A defined data owner and retention policy.
2. Authenticated access where records are private.
3. Durable storage outside the web server's temporary filesystem.
4. Input validation, abuse controls, audit logging, and backups.
5. A privacy review covering what is collected, who can see it, and how deletion works.
6. End-to-end tests using non-sensitive test data.
7. Public copy that matches the verified behavior exactly.

## Future module layout

When server code is modularized, use these boundaries:

- `src/config/` — environment parsing and non-secret configuration
- `src/middleware/` — reusable Express middleware
- `src/routes/` — HTTP route registration only
- `src/services/` — business operations and external-service calls
- `src/utils/` — small shared helpers with no hidden side effects

Do not create a parallel application beside `server.js`. Refactor the existing entry point in small, verified steps.


## Facebook integration boundary

The Facebook Page and related public HTML5 group link people to the free
public website. The planned private Exclusive Members group is not verified
as created, and membership backend code is not connected. See
[FACEBOOK_WEBSITE_INTEGRATION.md](FACEBOOK_WEBSITE_INTEGRATION.md) for the
verified surface map, manual approval rule, and remaining launch work.
