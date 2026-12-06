const mongoose = require('mongoose');

const { createError } = require('../error.js');
const deviceModel = require('../models/deviceModel.js');
const userModel = require('../models/userModel.js');
const { generateDeviceKey, hashDeviceKey, keyPrefix } = require('../lib/deviceKey.js');
const { isDemoAccount } = require('../lib/demo.js');

const MAX_DEVICES = 10;

const deviceJson = (device) => ({
    id: String(device._id),
    name: device.name,
    keyPrefix: device.keyPrefix,
    lastSeenAt: device.lastSeenAt || null,
    createdAt: device.createdAt,
});

const findOwnDevice = (req) => {
    if (!mongoose.isValidObjectId(req.params.id)) return null;
    return deviceModel.findOne({ _id: req.params.id, home: req.home._id });
};

const isDemoUser = async (req) => isDemoAccount(await userModel.findById(req.user.id));

module.exports.listDevices = async (req, res, next) => {
    try {
        const devices = await deviceModel.find({ home: req.home._id }).sort({ createdAt: 1 });
        res.json({ data: devices.map(deviceJson) });
    } catch (error) {
        next(error);
    }
};

// POST /devices: registers a sensor and returns its API key. The key is only shown once.
module.exports.createDevice = async (req, res, next) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name) return next(createError(400, 'Please give the device a name'));
    try {
        const count = await deviceModel.countDocuments({ home: req.home._id });
        if (count >= MAX_DEVICES) return next(createError(400, `A home can have at most ${MAX_DEVICES} devices`));
        const apiKey = generateDeviceKey();
        const device = await deviceModel.create({
            home: req.home._id,
            name,
            keyHash: hashDeviceKey(apiKey),
            keyPrefix: keyPrefix(apiKey),
        });
        res.status(201).json({ success: true, successMessage: 'Device added', device: deviceJson(device), apiKey });
    } catch (error) {
        if (error.name === 'ValidationError') return next(createError(400, 'The name is too long'));
        next(error);
    }
};

// POST /devices/:id/rotate-key: replaces the key (the old one stops working at once).
module.exports.rotateDeviceKey = async (req, res, next) => {
    try {
        const device = await findOwnDevice(req);
        if (!device) return next(createError(404, 'Device not found'));
        if (await isDemoUser(req)) return next(createError(403, 'Disabled for the demo account'));
        const apiKey = generateDeviceKey();
        device.keyHash = hashDeviceKey(apiKey);
        device.keyPrefix = keyPrefix(apiKey);
        await device.save();
        res.json({ success: true, successMessage: 'New key generated', device: deviceJson(device), apiKey });
    } catch (error) {
        next(error);
    }
};

// DELETE /devices/:id: the readings it already sent stay in the home's history.
module.exports.deleteDevice = async (req, res, next) => {
    try {
        const device = await findOwnDevice(req);
        if (!device) return next(createError(404, 'Device not found'));
        if (await isDemoUser(req)) return next(createError(403, 'Disabled for the demo account'));
        await device.deleteOne();
        res.json({ success: true, successMessage: 'Device removed' });
    } catch (error) {
        next(error);
    }
};
