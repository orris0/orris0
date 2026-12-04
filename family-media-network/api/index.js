// Vercel serverless entry point for Family Media Network.
// Place this file at family-media-network/api/index.js when the
// Vercel Root Directory is set to family-media-network/.
// Vercel runs this file for every request; it must export the
// Express app, not call app.listen() itself.
const app = require('../server.js');

module.exports = app;
