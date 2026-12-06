const mongoose = require('mongoose');

// A home belongs to one user. Its devices post readings, and its city is the location
// shown on the dashboard. Its time zone decides how readings are grouped into days.
const homeSchema = new mongoose.Schema({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true,
        index: true,
    },
    name: {
        type: String,
        trim: true,
        maxlength: 60,
        default: 'My home',
    },
    city: {
        type: String,
        trim: true,
        maxlength: 80,
        default: '',
    },
    country: {
        type: String,
        trim: true,
        maxlength: 80,
        default: '',
    },
    timezone: {
        type: String,
        default: () => process.env.TIMEZONE || 'Europe/Paris',
    },
}, { timestamps: true });

module.exports = mongoose.model('homes', homeSchema);
