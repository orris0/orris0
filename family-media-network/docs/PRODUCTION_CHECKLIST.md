# Production checklist

## Change preparation

- [ ] Purpose and affected routes are clear.
- [ ] Existing live behavior was checked before editing.
- [ ] No unrelated files are included.
- [ ] No secrets or sensitive records are included.
- [ ] New claims have a source or are removed.
- [ ] Form, payment, account, and storage wording matches verified behavior.

## Automated checks

- [ ] `npm run check`
- [ ] `npm test`
- [ ] `node scripts/check-production.js`

## Manual checks

- [ ] Home page loads with styling and scripts.
- [ ] Changed links and anchors work.
- [ ] Mobile layout has no overlap or horizontal overflow.
- [ ] Keyboard focus is visible on changed controls.
- [ ] Crisis and legal-information wording remains accurate.
- [ ] Disabled or browser-only forms cannot be mistaken for live intake.

## Release

- [ ] Commit is on `master`.
- [ ] Vercel production deployment for the commit is `READY`.
- [ ] Live domain serves the new version in a fresh load.
- [ ] Changed routes were checked on the live domain.
- [ ] Remaining limitations are reported plainly.
- [ ] Changelog or project notes were updated when the change is durable.
