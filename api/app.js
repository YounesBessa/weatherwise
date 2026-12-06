const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const routes = require('./routes/index.js');
const { allowedOrigins, checkOrigin } = require('./middleware/security.js');

// Builds the Express app (without connecting to MongoDB or listening), so the tests can
// use it with supertest.
const createApp = () => {
    const app = express();
    app.disable('x-powered-by');

    // Behind a reverse proxy (Caddy, nginx, Cloudflare...), set TRUST_PROXY=1 so rate
    // limiting sees the visitor's IP and req.secure reflects HTTPS.
    if (process.env.TRUST_PROXY) {
        const value = process.env.TRUST_PROXY;
        app.set('trust proxy', /^\d+$/.test(value) ? Number(value) : value);
    }

    app.use(cors({
        origin: allowedOrigins(),
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Accept', 'x-api-key'],
        credentials: true,
    }));

    // JSON only: form or text/plain bodies (which a malicious site could send without a
    // CORS preflight) are not parsed.
    app.use(express.json({ limit: '10kb' }));
    // Express 5 leaves req.body undefined when nothing was parsed.
    app.use((req, res, next) => {
        if (req.body === undefined) req.body = {};
        next();
    });
    app.use(cookieParser(process.env.COOKIE_SECRET || process.env.SECRET_KEY));
    app.use(checkOrigin);

    app.get('/', (req, res) => res.send('ok'));
    app.get('/healthz', (req, res) => {
        const up = mongoose.connection.readyState === 1;
        res.status(up ? 200 : 503).json({ ok: up });
    });

    app.use(routes());

    app.use((req, res) => res.status(404).json({ success: false, status: 404, errorMessage: 'Not found' }));

    // eslint-disable-next-line no-unused-vars
    app.use((err, req, res, next) => {
        let status = err.status || err.statusCode || 500;
        let errorMessage = err.errorMessage;
        if (err.type === 'entity.parse.failed') errorMessage = 'Invalid JSON body';
        if (err.type === 'entity.too.large') errorMessage = 'Request body too large';
        if (status >= 500) {
            console.error(err);
            status = 500;
            errorMessage = 'Something went wrong, please try again';
        }
        res.status(status).json({ success: false, status, errorMessage: errorMessage || 'Bad request' });
    });

    return app;
};

module.exports = { createApp };
