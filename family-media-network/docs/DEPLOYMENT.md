# Deployment

## Production target

- Repository: `orris0/orris0`
- Project folder: `family-media-network/`
- Production branch: `master`
- Live site: https://orris0.vercel.app/
- Hosting: root Vercel project for the repository

GitHub Pages also publishes parts of this repository, including the separate Tourorris demo. A successful GitHub Pages build does not prove that the Family Media Network Vercel deployment updated, and the reverse is also true. Verify the actual domain being changed.

## Before pushing

From `family-media-network/`:

```bash
npm run verify
```

Then confirm:

- The diff contains only intended files.
- No `.env`, upload, evidence file, personal record, or secret is included.
- Public claims match systems that actually work.
- Links and anchors touched by the change resolve.
- The production branch head has not moved unexpectedly.

## After pushing

1. Confirm the new commit exists on `master`.
2. Confirm the Vercel production deployment for that commit reaches `READY`.
3. Load the live home page in a fresh browser session.
4. Check every route changed by the release.
5. Check mobile layout for changed pages.
6. Record the commit and any remaining limitation in the release notes or project memory.

Do not report a change as live from a successful push alone.

## Environment variables

Document names in `.env.example`; store values in the hosting provider. Never paste secret values into GitHub, chat, screenshots, or public pages.

Current standalone server configuration uses `PORT`. Other variables in `.env.example` are reserved for approved integrations and must not be treated as proof that those integrations are active.

## Rollback

Prefer a new revert commit over rewriting `master`. After reverting, repeat the deployment and live-route checks. Do not delete Vercel projects, domains, or repository folders as a rollback shortcut.

## Payments

A payment feature is production-ready only when:

- The payment account is confirmed active for live payments.
- The public button uses the real payment link.
- Delivery after payment is defined and tested.
- Refund, receipt, tax, and support responsibilities are documented.
- One small live test payment and its delivery path pass.

Until then, keep placeholder wording honest and do not promise instant delivery.
