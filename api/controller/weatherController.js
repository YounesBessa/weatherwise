const { createError } = require('../error.js');
const readingModel = require('../models/readingModel.js');
const deviceModel = require('../models/deviceModel.js');
const dailyHistoryModel = require('../models/dailyHistoryModel.js');
const { addToDailyHistory, toDailySummary } = require('../services/history.js');
const { dayOf, daynameOf } = require('../lib/time.js');

// A buffered reading can be at most this old when the firmware finally sends it.
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

const RANGES = {
    lighting: [0, 200000], // lux
    temperature: [-40, 85], // DHT11/DHT22 range, °C
    humidity: [0, 100], // % RH
};

const toNumber = (v) => (v === undefined || v === null || v === '' ? NaN : Number(v));

// Parses and validates the measurements sent by a device. Returns an error message, or
// the reading. Numeric strings are accepted (older firmware sent strings).
const parseReading = (body) => {
    const reading = {};
    for (const [field, [min, max]] of Object.entries(RANGES)) {
        const value = toNumber(body[field]);
        // The DHT11 returns NaN when a read fails.
        if (!Number.isFinite(value)) return { error: `${field} must be a number` };
        if (value < min || value > max) return { error: `${field} must be between ${min} and ${max}` };
        reading[field] = value;
    }
    if (body.lightRaw !== undefined) {
        const raw = toNumber(body.lightRaw);
        if (Number.isFinite(raw) && raw >= 0 && raw <= 4095) reading.lightRaw = Math.round(raw);
    }
    // "age": seconds since the reading was taken (readings buffered by the firmware while
    // the API was unreachable). The board has no real-time clock, so it cannot send a date.
    const age = body.age === undefined ? 0 : toNumber(body.age);
    if (!Number.isFinite(age) || age < 0 || age > MAX_AGE_SECONDS) {
        return { error: `age must be a number of seconds between 0 and ${MAX_AGE_SECONDS}` };
    }
    reading.measuredAt = new Date(Date.now() - Math.round(age) * 1000);
    return { reading };
};

const readingJson = (r) => ({
    lighting: Math.round(r.lighting),
    lightRaw: r.lightRaw ?? null,
    temperature: Number(r.temperature.toFixed(1)),
    humidity: Number(r.humidity.toFixed(1)),
    measuredAt: r.measuredAt,
});

// POST /current-weather (device key): stores a live reading and adds it to its day's history.
module.exports.currentWeatherInput = async (req, res, next) => {
    const { reading, error } = parseReading(req.body);
    if (error) return next(createError(400, error));

    try {
        const saved = await readingModel.create({ ...reading, home: req.home._id, device: req.device._id });
        const day = await addToDailyHistory(req.home, reading);
        await deviceModel.updateOne({ _id: req.device._id }, { lastSeenAt: new Date() });
        res.status(201).json({ success: true, reading: readingJson(saved), day: toDailySummary(day) });
    } catch (err) {
        next(err);
    }
};

// POST /weather-input (device key): sets a whole day's summary by hand (e.g. to import
// data from another logger). Replaces the existing summary for that day.
module.exports.weatherInput = async (req, res, next) => {
    const { reading, error } = parseReading({ ...req.body, age: 0 });
    if (error) return next(createError(400, error));

    let date = req.body.date;
    if (date === undefined) {
        date = dayOf(new Date(), req.home.timezone).date;
    } else if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
        return next(createError(400, 'date must be formatted as YYYY-MM-DD'));
    }

    try {
        const day = await dailyHistoryModel.findOneAndUpdate(
            { home: req.home._id, date },
            {
                dayname: daynameOf(date),
                samples: 1,
                sumLighting: reading.lighting,
                sumTemperature: reading.temperature,
                sumHumidity: reading.humidity,
                minTemperature: reading.temperature,
                maxTemperature: reading.temperature,
                maxLighting: reading.lighting,
            },
            { upsert: true, returnDocument: 'after' },
        );
        res.status(201).json({ success: true, day: toDailySummary(day) });
    } catch (err) {
        next(err);
    }
};

// GET /current-weather: latest reading of the signed-in user's home (empty if none yet),
// with the device that sent it.
module.exports.currentWeather = async (req, res, next) => {
    try {
        const latest = await readingModel.findOne({ home: req.home._id }).sort({ measuredAt: -1 });
        if (!latest) return res.json({ data: [], device: null });
        const device = await deviceModel.findById(latest.device);
        res.json({
            data: [readingJson(latest)],
            device: device ? { id: String(device._id), name: device.name, lastSeenAt: device.lastSeenAt } : null,
        });
    } catch (err) {
        next(err);
    }
};

// GET /readings?hours=24: the home's readings over the last `hours` (1-168), averaged
// into buckets (15 min up to 48 h, 1 h beyond) for the dashboard chart.
module.exports.readings = async (req, res, next) => {
    const hours = Math.min(Math.max(Number.parseInt(req.query.hours, 10) || 24, 1), 168);
    const binMinutes = hours <= 48 ? 15 : 60;
    try {
        const data = await readingModel.aggregate([
            { $match: { home: req.home._id, measuredAt: { $gte: new Date(Date.now() - hours * 3600 * 1000) } } },
            {
                $group: {
                    _id: { $dateTrunc: { date: '$measuredAt', unit: 'minute', binSize: binMinutes } },
                    lighting: { $avg: '$lighting' },
                    temperature: { $avg: '$temperature' },
                    humidity: { $avg: '$humidity' },
                },
            },
            { $sort: { _id: 1 } },
        ]);
        res.json({
            hours,
            binMinutes,
            data: data.map((b) => ({
                time: b._id,
                lighting: Math.round(b.lighting),
                temperature: Number(b.temperature.toFixed(1)),
                humidity: Number(b.humidity.toFixed(1)),
            })),
        });
    } catch (err) {
        next(err);
    }
};

// GET /forecast-weather?days=7: the last `days` (1-90) daily summaries, oldest first.
module.exports.forecastWeather = async (req, res, next) => {
    const days = Math.min(Math.max(Number.parseInt(req.query.days, 10) || 7, 1), 90);
    try {
        const data = await dailyHistoryModel.find({ home: req.home._id }).sort({ date: -1 }).limit(days);
        res.json({ data: data.reverse().map(toDailySummary) });
    } catch (err) {
        next(err);
    }
};

module.exports.parseReading = parseReading;
