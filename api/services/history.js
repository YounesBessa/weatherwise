const dailyHistoryModel = require('../models/dailyHistoryModel.js');
const { dayOf } = require('../lib/time.js');

// Adds a reading to its day's summary (created on the first reading of the day).
const addToDailyHistory = (home, reading) => {
    const { date, dayname } = dayOf(reading.measuredAt, home.timezone);
    return dailyHistoryModel.findOneAndUpdate(
        { home: home._id, date },
        {
            $setOnInsert: { dayname },
            $inc: {
                samples: 1,
                sumLighting: reading.lighting,
                sumTemperature: reading.temperature,
                sumHumidity: reading.humidity,
            },
            $min: { minTemperature: reading.temperature },
            $max: { maxTemperature: reading.temperature, maxLighting: reading.lighting },
        },
        { upsert: true, returnDocument: 'after' },
    );
};

const round = (value, digits) => (value === undefined || value === null ? null : Number(value.toFixed(digits)));

// Public shape of a daily summary (averages rounded for display).
const toDailySummary = (day) => {
    const n = day.samples || 1;
    return {
        date: day.date,
        dayname: day.dayname,
        lighting: round(day.sumLighting / n, 0),
        temperature: round(day.sumTemperature / n, 1),
        humidity: round(day.sumHumidity / n, 1),
        minTemperature: round(day.minTemperature, 1),
        maxTemperature: round(day.maxTemperature, 1),
        maxLighting: round(day.maxLighting, 0),
        samples: day.samples,
    };
};

module.exports = { addToDailyHistory, toDailySummary };
