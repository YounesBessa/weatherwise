const mongoose = require('mongoose');

// A sensor (ESP8266 / Uno + ESP-01 running the firmware, or the simulator). It
// authenticates with its own API key in the "x-api-key" header; only a SHA-256 hash of
// the key is stored.
const deviceSchema = new mongoose.Schema({
    home: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'homes',
        required: true,
        index: true,
    },
    name: {
        type: String,
        trim: true,
        required: true,
        maxlength: 60,
    },
    keyHash: {
        type: String,
        required: true,
        unique: true,
        select: false,
    },
    // First characters of the key, to recognise it in the settings screen.
    keyPrefix: {
        type: String,
    },
    lastSeenAt: {
        type: Date,
    },
}, { timestamps: true });

module.exports = mongoose.model('devices', deviceSchema);
