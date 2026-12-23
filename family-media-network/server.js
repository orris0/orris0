const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const app = express();

// Security headers (2026-12-23 production pass).
// CSP is report-only on purpose: pages use inline scripts/styles and link out
// to Jitsi Meet, so an enforcing CSP could break working pages. Report-only
// lets violations be observed first; tighten to enforcing after review.
app.use(helmet({
    contentSecurityPolicy: {
        reportOnly: true,
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", 'https:'],
            imgSrc: ["'self'", 'data:', 'https:'],
            mediaSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'", 'https:'],
            frameSrc: ["'self'", 'https://meet.jit.si', 'https:'],
            fontSrc: ["'self'", 'data:', 'https:'],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            frameAncestors: ["'self'"]
        }
    },
    crossOriginEmbedderPolicy: false, // do not block embedded/linked media
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }, // Jitsi opens in a new tab
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow OG/social image sharing
    frameguard: { action: 'sameorigin' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    permittedCrossDomainPolicies: { permittedPolicies: 'none' }
}));
app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    if (req.path === '/media-vault' || req.path.startsWith('/media-vault/')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
});

// Shelter Media is a single large page with embedded media; inject its SEO
// meta and legal footer links at serve time instead of rewriting the file.
let shelterMediaCache = null;
app.get(['/shelter-media', '/shelter-media/'], (req, res, next) => {
    try {
        if (!shelterMediaCache) {
            let html = fs.readFileSync(path.join(__dirname, 'public', 'shelter-media', 'index.html'), 'utf8');
            if (!html.includes('property="og:image"')) {
                const meta = [
                    '<meta name="description" content="Shelter Media — 44 dated shelter photos and 10 videos, including The Travellers Hotel (March-May 2021) and The Andrews video. Family Media Network.">',
                    '<meta name="robots" content="index,follow">',
                    '<link rel="canonical" href="https://orris0.vercel.app/shelter-media/">',
                    '<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">',
                    '<meta property="og:type" content="website">',
                    '<meta property="og:site_name" content="Family Media Network">',
                    '<meta property="og:title" content="Shelter Media — Family Media Network">',
                    '<meta property="og:description" content="44 dated shelter photos and 10 videos, including The Travellers Hotel and The Andrews.">',
                    '<meta property="og:url" content="https://orris0.vercel.app/shelter-media/">',
                    '<meta property="og:image" content="https://orris0.vercel.app/assets/og-cover.svg">',
                    '<meta name="twitter:card" content="summary_large_image">',
                    '<meta name="twitter:title" content="Shelter Media — Family Media Network">',
                    '<meta name="twitter:description" content="44 dated shelter photos and 10 videos, including The Travellers Hotel and The Andrews.">',
                    '<meta name="twitter:image" content="https://orris0.vercel.app/assets/og-cover.svg">'
                ].join('\n');
                html = html.includes('</head>') ? html.replace('</head>', meta + '\n</head>') : meta + html;
            }
            if (!html.includes('href="/privacy/"')) {
                const legal = '<footer style="padding:1.5rem;text-align:center"><nav aria-label="Legal"><a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/refund/">Refunds</a> · <a href="/">Family Media Network home</a></nav></footer>';
                html = html.includes('</body>') ? html.replace('</body>', legal + '</body>') : html + legal;
            }
            shelterMediaCache = html;
        }
        res.type('html').send(shelterMediaCache);
    } catch (err) {
        next();
    }
});

app.get('/favicon.ico', (req, res) => {
    res.type('image/svg+xml').sendFile(path.join(__dirname, 'public', 'assets', 'favicon.svg'));
});
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve all frontend directory elements cleanly
app.use(express.static(path.join(__dirname, 'public')));

// FIX (2026-12-02): Explicit home routes for Vercel.
// Previously there was no app.get('/') and no app.get('/home'),
// so Express answered "Cannot GET /" at the root. These routes
// must come before the catch-all app.get('*') below.
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/home', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Explicit Facility Action Registries
const trackedFacilities = [
    'the-kelly',
    'the-andrews',
    'the-travellers-hotel',
    'breaking-ground',
    'brc-25th-street'
];

trackedFacilities.forEach(facility => {
    app.get(`/registries/${facility}`, (req, res) => {
        res.sendFile(path.join(__dirname, 'public', 'registries', `${facility}.html`));
    });
});

// Bookshelf API: Links and showcases your 4 specific web development books
app.get('/api/bookshelf', (req, res) => {
    res.json([
        { id: 1, title: "Creating a Website: The Missing Manual", blueprint: "Creating-a-website.git", use: "Express backend backbone and file routing matrices." },
        { id: 2, title: "Practical HTML5 Projects", blueprint: "orris0.git", use: "Semantic section layouts for chronological facility tracking." },
        { id: 3, title: "jQuery: Novice to Ninja", blueprint: "jquery-novice-to-ninja.git", use: "Zero-trace user data handling and secure clipboard triggers." },
        { id: 4, title: "CSS Secrets by Lea Verou", blueprint: "css-secrets.git", use: "Trauma-informed, accessible high-contrast component styling." }
    ]);
});

// Catch-all API error block to block unexpected token parsing crashes
app.use('/api/*', (req, res) => {
    res.status(404).json({ status: "error", error: "Data pipeline target not found." });
});

// Main UI page catch-all redirection fallback
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Master central error management middleware
app.use((err, req, res, next) => {
    console.error(`[SECURE ERROR CAUGHT]: ${err.message}`);
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(500).json({ status: "error", error: "A secure operational fallback has occurred." });
    }
    res.status(500).send('An unexpected framework interruption occurred. Your browsing metrics remain protected.');
});

// FIX (2026-12-02): Only listen when run directly with `node server.js`.
// On Vercel, api/index.js requires this file and Vercel serves the
// exported app as a serverless function — it must not call listen().
const PORT = process.env.PORT || 3000;
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`[Family Media Network Active] Running on http://localhost:${PORT}`);
    });
}

module.exports = app;
