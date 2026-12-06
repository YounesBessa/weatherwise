const mongoose = require('mongoose');

const RETENTION_DAYS = Number(process.env.READINGS_RETENTION_DAYS) || 35;

// One live reading posted by a device. Raw readings are kept for READINGS_RETENTION_DAYS
// (TTL index); the daily summaries in "histories" are kept forever.
const readingSchema = new mongoose.Schema({
    home: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'homes',
        required: true,
    },
    device: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'devices',
        required: true,
    },
    // Approximate illuminance in lux (calibrated by the firmware from the LDR reading).
    lighting: { type: Number, required: true },
    // Raw analog value (0-1023) as read by the board, when the device sends it.
    lightRaw: { type: Number },
    temperature: { type: Number, required: true }, // °C
    humidity: { type: Number, required: true },    // % RH
    // When the reading was taken. Differs from createdAt for readings the firmware
    // buffered while the API was unreachable.
    measuredAt: { type: Date, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

readingSchema.index({ home: 1, measuredAt: -1 });
readingSchema.index({ measuredAt: 1 }, { expireAfterSeconds: RETENTION_DAYS * 24 * 60 * 60 });

module.exports = mongoose.model('readings', readingSchema);
