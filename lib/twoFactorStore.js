// lib/twoFactorStore.js — persistent, encrypted storage for TOTP secrets.
//
// The 2FA routes store one record per user:
//   { secret: <encrypted>, backupCodes: [<sha256 hash>, ...] }
// Secrets are encrypted with AES-256-GCM before they touch any store, and
// backup codes are stored only as SHA-256 hashes, so a leaked store file
// or database dump does not expose usable credentials.
//
// Backends, chosen with TWO_FACTOR_STORE (default: auto):
//   auto   — Vercel KV when KV_REST_API_URL + KV_REST_API_TOKEN are set,
//            otherwise in-memory (with a startup warning).
//   kv     — Vercel KV / Upstash Redis over its REST API. The right choice
//            on Vercel serverless, where instances do not share memory.
//   file   — encrypted JSON file on disk. Good for a long-running server
//            (local, Termux). Does NOT share state on Vercel serverless.
//   memory — process memory only. Secrets vanish on restart.
//
// Encryption key: TWO_FACTOR_ENCRYPTION_KEY must be 64 hex characters
// (32 bytes). Generate one with:
//   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
// If it is not set, an ephemeral key is generated and a warning is logged;
// secrets stored with it cannot be read after a restart. Changing the key
// orphans existing secrets — affected users must run setup again.
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// --- encryption (AES-256-GCM) ---

function getEncryptionKey() {
    const hex = process.env.TWO_FACTOR_ENCRYPTION_KEY;
    if (hex && /^[0-9a-fA-F]{64}$/.test(hex)) return Buffer.from(hex, 'hex');
    if (hex) {
        throw new Error('TWO_FACTOR_ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
    }
    console.warn('[2FA] WARNING: TWO_FACTOR_ENCRYPTION_KEY is not set. Using an ephemeral key — 2FA secrets will NOT survive a restart. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
    return crypto.randomBytes(32);
}

const KEY = getEncryptionKey();

function encryptSecret(plaintext) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    return {
        iv: iv.toString('base64'),
        data: ciphertext.toString('base64'),
        tag: cipher.getAuthTag().toString('base64'),
    };
}

function decryptSecret(enc) {
    const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(enc.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(enc.tag, 'base64'));
    return Buffer.concat([
        decipher.update(Buffer.from(enc.data, 'base64')),
        decipher.final(),
    ]).toString('utf8');
}

function hashBackupCode(code) {
    return crypto.createHash('sha256').update(String(code).toUpperCase()).digest('hex');
}

// Record shapes:
//   live:   { secret: <plaintext>, backupCodes: Set<sha256 hash> }
//   stored: { secret: <encrypted object>, backupCodes: [<sha256 hash>, ...] }
function toStored(record) {
    return { secret: encryptSecret(record.secret), backupCodes: [...record.backupCodes] };
}

function fromStored(stored) {
    if (!stored || !stored.secret) return null;
    try {
        return { secret: decryptSecret(stored.secret), backupCodes: new Set(stored.backupCodes || []) };
    } catch (err) {
        // Wrong/rotated encryption key: the record cannot be read.
        // Treat the user as not set up instead of crashing the request.
        console.warn('[2FA] WARNING: could not decrypt a stored 2FA secret (key changed?). That user must run setup again.');
        return null;
    }
}

// --- backends ---

function createMemoryStore() {
    const data = new Map();
    return {
        name: 'memory',
        async getUser(username) { return fromStored(data.get(username)) || null; },
        async saveUser(username, record) { data.set(username, toStored(record)); },
    };
}

function createFileStore(filePath) {
    const file = filePath
        || process.env.TWO_FACTOR_DATA_FILE
        || path.join(__dirname, '..', 'data', 'two-factor.json');
    let cache = null;
    function load() {
        if (cache) return cache;
        try {
            cache = JSON.parse(fs.readFileSync(file, 'utf8'));
        } catch (err) {
            if (err.code !== 'ENOENT') throw err;
            cache = {};
        }
        return cache;
    }
    function persist() {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const tmp = file + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(load(), null, 2));
        fs.renameSync(tmp, file);
    }
    return {
        name: 'file',
        async getUser(username) { return fromStored(load()[username]) || null; },
        async saveUser(username, record) { load()[username] = toStored(record); persist(); },
    };
}

function createKvStore() {
    const base = (process.env.KV_REST_API_URL || '').replace(/\/$/, '');
    const token = process.env.KV_REST_API_TOKEN;
    if (!base || !token) {
        throw new Error('KV backend selected but KV_REST_API_URL / KV_REST_API_TOKEN are not set');
    }
    async function kv(...parts) {
        const url = base + '/' + parts.map(encodeURIComponent).join('/');
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error(`KV request failed: HTTP ${res.status}`);
        return res.json();
    }
    return {
        name: 'kv',
        async getUser(username) {
            const out = await kv('get', `2fa:user:${username}`);
            if (!out || out.result == null) return null;
            return fromStored(JSON.parse(out.result));
        },
        async saveUser(username, record) {
            await kv('set', `2fa:user:${username}`, JSON.stringify(toStored(record)));
        },
    };
}

function createStore() {
    const which = (process.env.TWO_FACTOR_STORE || 'auto').toLowerCase();
    if (which === 'kv') return createKvStore();
    if (which === 'file') return createFileStore();
    if (which === 'memory') return createMemoryStore();
    // auto: prefer KV when it is configured, otherwise memory with a warning.
    if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) return createKvStore();
    console.warn('[2FA] No persistent store configured (TWO_FACTOR_STORE is not set and no KV env vars found). 2FA secrets live in memory only and will be lost on restart. Set TWO_FACTOR_STORE=file for a long-running server, or connect Vercel KV for serverless.');
    return createMemoryStore();
}

module.exports = { createStore, hashBackupCode };
