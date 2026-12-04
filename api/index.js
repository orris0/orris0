// Vercel serverless entry point for the repo-root Express app.
// Place this file at api/index.js in the repo root when the
// Vercel Root Directory is the repo root (not family-media-network/).
// Vercel runs this file for every request; it must export the
// Express app, not call app.listen() itself.
// Note: the root app's POST /api/report uploads files to a local
// uploads/ folder, which does not persist on Vercel serverless.
// That route will still respond, but uploaded files will not be
// stored permanently — use the family-media-network/ deployment
// (the recommended path in README.md) if uploads matter.
const app = require('../server.js');

module.exports = app;
