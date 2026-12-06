const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'authToken';

// The JWT is only sent as a signed httpOnly cookie (never in the response body), so
// scripts running in the page cannot read it.
//
// SameSite:
//   - "lax" (default): the client and the API are on the same site, e.g. localhost:3000 and
//     localhost:5000, or app.example.com and api.example.com.
//   - "none": the client and the API are on different sites (e.g. *.pages.dev and a VPS).
//     The cookie is then always "Secure", so the API must be served over HTTPS.
const cookieOptions = (req) => {
    const sameSite = ['lax', 'strict', 'none'].includes((process.env.COOKIE_SAMESITE || '').toLowerCase())
        ? process.env.COOKIE_SAMESITE.toLowerCase()
        : 'lax';
    return {
        httpOnly: true,
        signed: true,
        sameSite,
        secure: sameSite === 'none' || process.env.COOKIE_SECURE === '1' || Boolean(req && req.secure),
        path: '/',
    };
};

const setAuthCookie = (req, res, user) => {
    const token = jwt.sign(
        { id: String(user._id), userName: user.userName },
        process.env.SECRET_KEY,
        { expiresIn: process.env.TOKEN_EXP || '1d' },
    );
    const days = Number(process.env.COOKIE_EXP) || 1;
    res.cookie(COOKIE_NAME, token, { ...cookieOptions(req), maxAge: days * 24 * 60 * 60 * 1000 });
};

const clearAuthCookie = (req, res) => {
    res.clearCookie(COOKIE_NAME, cookieOptions(req));
};

module.exports = { COOKIE_NAME, cookieOptions, setAuthCookie, clearAuthCookie };
