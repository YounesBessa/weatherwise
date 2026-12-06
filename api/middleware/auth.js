const jwt = require('jsonwebtoken');

const { createError } = require('../error.js');
const { COOKIE_NAME } = require('../lib/authCookie.js');
const { hashDeviceKey } = require('../lib/deviceKey.js');
const homeModel = require('../models/homeModel.js');
const deviceModel = require('../models/deviceModel.js');

// Verifies the JWT in the signed httpOnly "authToken" cookie set at login/registration.
module.exports.verifyToken = (req, res, next) => {
    const token = req.signedCookies && req.signedCookies[COOKIE_NAME];
    if (!token) {
        return next(createError(401, 'You are not signed in'));
    }
    try {
        req.user = jwt.verify(token, process.env.SECRET_KEY);
        next();
    } catch {
        return next(createError(401, 'Your session has expired, please sign in again'));
    }
};

// verifyToken + loads the signed-in user's home into req.home (created if missing, e.g.
// for accounts that existed before homes were introduced).
module.exports.withHome = (req, res, next) => {
    module.exports.verifyToken(req, res, async (err) => {
        if (err) return next(err);
        try {
            req.home = await homeModel.findOneAndUpdate(
                { owner: req.user.id },
                { $setOnInsert: { owner: req.user.id } },
                { upsert: true, returnDocument: 'after' },
            );
            next();
        } catch (error) {
            next(error);
        }
    });
};

// Device ingestion: the "x-api-key" header must be the key of a registered device. Sets
// req.device and req.home.
module.exports.verifyDevice = async (req, res, next) => {
    const key = req.headers['x-api-key'];
    if (!key || typeof key !== 'string') {
        return next(createError(401, 'Missing device API key (x-api-key header)'));
    }
    try {
        const device = await deviceModel.findOne({ keyHash: hashDeviceKey(key) });
        if (!device) {
            return next(createError(401, 'Invalid device API key'));
        }
        const home = await homeModel.findById(device.home);
        if (!home) {
            return next(createError(401, 'This device is not linked to a home'));
        }
        req.device = device;
        req.home = home;
        next();
    } catch (error) {
        next(error);
    }
};
