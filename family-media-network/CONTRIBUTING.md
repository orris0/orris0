# Contributing

## Working rules

1. Keep changes small and tied to one clear outcome.
2. Check the live page and current `master` head before editing production files.
3. Preserve public routes unless a redirect plan is included.
4. Run `npm run verify` from this folder before pushing.
5. Update documentation when deployment, data handling, or public behavior changes.
6. Verify the live domain after deployment; a push alone is not proof.

## Never commit

- Passwords, API keys, access tokens, or real `.env` files
- Survivor reports or identifying personal information
- Evidence uploads or private correspondence
- Local dependency folders, logs, or generated runtime data
- Claims about payments, intake, accounts, or storage that have not been tested end to end

## Content changes

Follow [docs/CONTENT_AND_SAFETY.md](docs/CONTENT_AND_SAFETY.md). When a number, facility name, helpline, or process changes, search the project for every repeated copy before release.
