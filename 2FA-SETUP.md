# 2FA storage setup

The 2FA routes (`/api/2fa/setup`, `/api/2fa/verify`) keep secrets encrypted
(AES-256-GCM) and backup codes hashed (SHA-256) in a store chosen with
`TWO_FACTOR_STORE`. No new npm packages are needed — encryption uses
Node's built-in `crypto`, and the KV backend uses built-in `fetch`.

## 1. Encryption key (required for persistence)

Generate a key:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set it as `TWO_FACTOR_ENCRYPTION_KEY` (64 hex characters). Without it the
server generates an ephemeral key and warns at startup — 2FA will work,
but secrets cannot be read after a restart. **Changing the key orphans
existing secrets**; affected users must run setup again.

Never commit the key. Never commit the data file.

## 2. Pick a store

| `TWO_FACTOR_STORE` | When to use it |
| --- | --- |
| `auto` (default) | Vercel KV if its env vars exist, otherwise memory. |
| `kv` | Vercel serverless (production). Instances share the KV store. |
| `file` | A long-running server (local, Termux). Persists across restarts. |
| `memory` | Trying it out. Secrets vanish on restart. |

### Vercel KV (production)

1. In Vercel, open the project → **Storage** → **Create** → **KV**.
2. Connect it to the project. Vercel adds `KV_REST_API_URL` and
   `KV_REST_API_TOKEN` to the project's env vars automatically.
3. Redeploy. The server picks up KV automatically (`auto`).
4. Set `TWO_FACTOR_ENCRYPTION_KEY` in the project's env vars too, so a
   redeploy does not orphan secrets.

### File (local / Termux)

```bash
TWO_FACTOR_STORE=file TWO_FACTOR_ENCRYPTION_KEY=<your key> node server.js
```

Secrets go to `data/two-factor.json` (override with
`TWO_FACTOR_DATA_FILE`). Add this to `.gitignore` so the file never
reaches GitHub:

```
data/
```

### Memory (default when nothing is configured)

Works with no setup. The server logs a warning at startup that secrets
are not persisted.

## 3. Files this patch adds

- `server.js` — 2FA routes (`GET /2fa`, `POST /api/2fa/setup`,
  `POST /api/2fa/verify`), wired to the store.
- `lib/twoFactorStore.js` — encryption + store backends.
- `family-media-network/public/2fa.html` — setup/verify page.
- `package.json` — adds `otplib` and `qrcode`.
