const express = require('express');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const app = express();

// Absolute privacy shield hiding backend technologies from scanning malicious software
app.use(helmet({ contentSecurityPolicy: false }));
app.disable('x-powered-by');
// Same-origin site: no open CORS policy is needed.
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Social share cover images (1200x630 JPEG) for link previews.
// og:image must be a real JPEG/PNG — platforms ignore SVG covers.
const ogCovers = require('./og-covers');
function sendOgCover(buffer) {
    return (req, res) => {
        res.set({
            'Content-Type': 'image/jpeg',
            'Content-Length': buffer.length,
            'Cache-Control': 'public, max-age=86400'
        });
        return res.send(buffer);
    };
}
app.get('/christmas-family-celebration/cover.jpg', sendOgCover(ogCovers.christmas));
app.get('/assets/og-cover.jpg', sendOgCover(ogCovers.fmn));

// Baker Hearth gallery photos (supplied by Orris, EXIF stripped).
const christmasGallery = require('./christmas-gallery');
app.get('/christmas-family-celebration/photos/vegan-xmas.jpg', sendOgCover(christmasGallery.veganXmas));
app.get('/christmas-family-celebration/photos/grinch-xmas.jpg', sendOgCover(christmasGallery.grinchXmas));
app.get('/christmas-family-celebration/photos/snow-globe.jpg', sendOgCover(christmasGallery.snowGlobeStill));
// Christmas album photos supplied by Orris 2026-12-26 (cropped, deduped).
const christmasAlbum = require('./christmas-album');
app.get('/christmas-family-celebration/photos/album/:slug.jpg', (req, res) => {
    const buffer = christmasAlbum[req.params.slug];
    if (!buffer) return res.status(404).send('Not found');
    return sendOgCover(buffer)(req, res);
});
app.get('/christmas-family-celebration/photos/snow-globe.mp4', (req, res) => {
    const buffer = christmasGallery.snowGlobeVideo;
    const range = req.headers.range;
    res.set({ 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400' });
    if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (m) {
            const start = m[1] ? parseInt(m[1], 10) : 0;
            const end = m[2] ? Math.min(parseInt(m[2], 10), buffer.length - 1) : buffer.length - 1;
            if (start <= end) {
                res.status(206).set({ 'Content-Range': `bytes ${start}-${end}/${buffer.length}`, 'Content-Length': end - start + 1 });
                return res.send(buffer.subarray(start, end + 1));
            }
        }
    }
    res.set('Content-Length', buffer.length);
    return res.send(buffer);
});

// Serve frontend directories
app.use(express.static(path.join(__dirname, 'public')));

// FIX (2026-12-04): Also serve the family-media-network subfolder's
// public assets (images, css-secrets, registries pages, etc.) so the
// whole family-media-network site works from this one project.
app.use(express.static(path.join(__dirname, 'family-media-network', 'public')));

// FIX (2026-12-02): Explicit home routes for Vercel.
// Previously there was no app.get('/') and no app.get('/home'),
// so Express answered "Cannot GET /" at the root. These routes
// must come before the catch-all app.get('*') below.
// Note: root public/index.html does not exist in the repo —
// the real Family Media Network home page is at
// family-media-network/public/index.html — so this helper
// serves the root file when it exists, and falls back to
// that file when it does not.
function sendHomePage(req, res) {
    const rootIndex = path.join(__dirname, 'public', 'index.html');
    const fmnIndex = path.join(__dirname, 'family-media-network', 'public', 'index.html');
    if (fs.existsSync(rootIndex)) {
        return res.sendFile(rootIndex);
    }
    return res.sendFile(fmnIndex);
}

app.get('/', sendHomePage);
app.get('/home', sendHomePage);

// Dynamic API Endpoints
app.get('/api/bookshelf', (req, res) => {
    res.json([
        { id: 1, title: "Creating a Website: The Missing Manual", blueprint: "Creating-a-website.git", use: "Express framework routing and backend infrastructure design." },
        { id: 2, title: "Practical HTML5 Projects", blueprint: "orris0.git", use: "Semantic, chronological layouts tracking shelter metric updates." },
        { id: 3, title: "jQuery: Novice to Ninja", blueprint: "jquery-novice-to-ninja.git", use: "Metadata-stripping frontend handlers and dynamic layout manipulation." },
        { id: 4, title: "CSS Secrets by Lea Verou", blueprint: "css-secrets.git", use: "High-contrast accessible designs tailored for disabled user bases." }
    ]);
});

// Report intake is NOT connected: Vercel serverless storage does not
// persist and no reviewed backend exists yet. Never claim success.
app.post('/api/report', (req, res) => {
    res.status(503).json({ error: "Report intake is not connected yet. Nothing was received or stored." });
});

// Explicit Facility Array Router
// FIX (2026-12-04): Registry pages live in family-media-network/public/registries,
// not in the root public folder (which only holds css/).
const facilities = ['the-kelly', 'brc-25th-street', 'the-andrews', 'the-travellers-hotel', 'breaking-ground'];
facilities.forEach(item => {
    app.get(`/registries/${item}`, (req, res) => res.sendFile(path.join(__dirname, 'family-media-network', 'public', 'registries', `${item}.html`)));
});

app.get('/know-your-rights', (req, res) => res.sendFile(path.join(__dirname, 'family-media-network', 'public', 'know-your-rights', 'index.html')));

// Catch-all route security block blocking 'Unexpected token < in JSON' parsing crashes
app.use('/api/*', (req, res) => res.status(404).json({ error: "API data target missing." }));
// FIX (2026-12-04): Root public/index.html does not exist, so the old
// catch-all would fail. Reuse sendHomePage, which falls back to the
// family-media-network home page.
app.use((req, res) => {
    if (req.method !== 'GET') return res.status(404).json({ error: "Not found." });
    return res.status(404).sendFile(path.join(__dirname, 'family-media-network', 'public', '404.html'));
});

// Error Interceptor Layer
app.use((err, req, res, next) => {
    if (req.originalUrl.startsWith('/api/')) return res.status(500).json({ error: "Internal server error." });
    res.status(500).send("Internal server error.");
});

// FIX (2026-12-02): The second error handler below was in the
// original file after app.listen(), preceded by two orphaned
// lines with no opening /* — those stray lines have been removed.
// The handler itself is unchanged, and it now runs before listen,
// as error handlers must.

// Second error handler: intercepts exceptions and strips dangerous traces.
app.use((err, req, res, next) => {
    // Log the error internally for maintainer awareness, keeping stack logs isolated from traffic
    console.error(`[SYSTEM FAULT ENCOUNTERED]: ${err.message || 'Unknown Exception'}`);

    // Check if the system failure was specifically a malformed JSON payload submission
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ 
            status: "error", 
            code: "BAD_REQUEST_PAYLOAD",
            error: "The transmission data packet structure is invalid or corrupt." 
        });
    }

    // Determine target content-type response formatting
    const isApiRequest = req.originalUrl.startsWith('/api/');

    if (isApiRequest) {
        // ALWAYS shield your network by blocking system stack traces from leaking to clients
        return res.status(500).json({
            status: "error",
            code: "INTERNAL_SERVER_FAULT",
            error: "A secure operational fallback has occurred. The request could not be processed at this time."
        });
    } else {
        // Fallback for standard page navigation errors, returning a clean layout response
        res.status(500).set('Content-Type', 'text/html').send(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>Platform Interruption | Family Media Network</title>
                <style>
                    body { font-family: sans-serif; text-align: center; padding: 50px; background: #f8f9fa; color: #333; }
                    .card { max-width: 500px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); border-top: 4px solid #d9534f; }
                    a { color: #0275d8; text-decoration: none; font-weight: bold; }
                    p { line-height: 1.6; }
                </style>
            </head>
            <body>
                <div class="card">
                    <h2>🔒 Secure Fallback Mode Active</h2>
                    <p>An internal platform configuration constraint has redirected your current session to a secure state.</p>
                    <p>No client system metrics, personal tracking profiles, or location datasets were exposed during this interruption.</p>
                    <hr style="border:0; border-top:1px solid #eee; margin:20px 0;">
                    <p><a href="/">Return to Main Platform Interface</a></p>
                </div>
            </body>
            </html>
        `);
    }
});

// FIX (2026-12-02): Only listen when run directly with `node server.js`.
// On Vercel, api/index.js requires this file and Vercel serves the
// exported app as a serverless function — it must not call listen().
const PORT = process.env.PORT || 3000;
if (require.main === module) {
    app.listen(PORT, () => console.log(`[Family Media Network Online] Execution running safely on http://localhost:${PORT}`));
}

module.exports = app;
