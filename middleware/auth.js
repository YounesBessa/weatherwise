const jwt = require('jsonwebtoken');

const { createError } = require('../error.js');

// Verifies the JWT sent by the client, either as "Authorization: Bearer <token>"
// or as the signed "authToken" cookie set at login/registration.
module.exports.verifyToken = (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ')
        ? header.slice(7)
        : req.signedCookies && req.signedCookies.authToken;

    if (!token) {
        return next(createError(401, 'You are not authenticated!'));
    }

    try {
        req.user = jwt.verify(token, process.env.SECRET_KEY);
        next();
    } catch (error) {
        return next(createError(401, 'Your session is invalid or has expired, please log in again'));
    }
};

// Only lets an authenticated user read or modify their own account (/:id routes).
module.exports.verifyUser = (req, res, next) => {
    module.exports.verifyToken(req, res, (err) => {
        if (err) return next(err);
        if (req.user.id !== req.params.id) {
            return next(createError(403, 'You are not allowed to access this account!'));
        }
        next();
    });
};

// Protects the sensor ingestion endpoints. If SENSOR_API_KEY is set, the device must
// send it in the "x-api-key" header; if it is not set, the endpoints stay open (as in
// the original prototype) so the existing sensor setup keeps working.
module.exports.verifySensor = (req, res, next) => {
    const key = process.env.SENSOR_API_KEY;
    if (key && req.headers['x-api-key'] !== key) {
        return next(createError(401, 'Invalid sensor API key'));
    }
    next();
};
