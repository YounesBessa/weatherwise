const mongoose = require('mongoose');

// One document per home and day (in the home's time zone). Live readings are added with
// atomic $inc/$min/$max updates, so out-of-order or concurrent readings are fine; the
// averages are computed when the history is read.
const dailyHistorySchema = new mongoose.Schema({
    home: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'homes',
        required: true,
    },
    date: { type: String, required: true }, // YYYY-MM-DD
    dayname: { type: String },
    samples: { type: Number, default: 0 },
    sumLighting: { type: Number, default: 0 },
    sumTemperature: { type: Number, default: 0 },
    sumHumidity: { type: Number, default: 0 },
    minTemperature: { type: Number },
    maxTemperature: { type: Number },
    maxLighting: { type: Number },
}, { timestamps: true });

dailyHistorySchema.index({ home: 1, date: -1 }, { unique: true });

module.exports = mongoose.model('histories', dailyHistorySchema);
