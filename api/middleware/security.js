const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const { createError } = require('../error.js');

const allowedOrigins = () => (process.env.CLIENT_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

// CSRF protection for the cookie-authenticated routes: a browser always sends an Origin
// header on cross-origin POST/PUT/DELETE requests, so reject the ones that do not come
// from the client. Requests without Origin (sensors, curl) are not affected.
const checkOrigin = (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.headers.origin;
    if (origin && !allowedOrigins().includes(origin)) {
        return next(createError(403, 'Origin not allowed'));
    }
    next();
};

const limiter = (windowMinutes, limit, message, extra = {}) => rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) => next(createError(429, message)),
    ...extra,
});

// Login: LOGIN_RATE_LIMIT failed attempts per IP and 15 minutes (successful logins are not counted).
const loginLimiter = () => limiter(15, Number(process.env.LOGIN_RATE_LIMIT) || 10,
    'Too many failed sign-in attempts, please try again in 15 minutes', { skipSuccessfulRequests: true });

// Registration: REGISTER_RATE_LIMIT accounts per IP and hour.
const registerLimiter = () => limiter(60, Number(process.env.REGISTER_RATE_LIMIT) || 5,
    'Too many accounts created from this address, please try again later');

// Ingestion: 120 requests per minute and device key (a sensor sends 1, plus its backlog).
const ingestLimiter = () => limiter(1, Number(process.env.INGEST_RATE_LIMIT) || 120,
    'Too many readings, slow down', { keyGenerator: (req) => req.headers['x-api-key'] ? String(req.headers['x-api-key']) : ipKeyGenerator(req.ip) });

module.exports = { allowedOrigins, checkOrigin, loginLimiter, registerLimiter, ingestLimiter };
