const { createError } = require("../error.js")
const forecastWeatherModel = require('../models/forecastWeatherModel.js')
const currentWeatherModel = require('../models/currentWeatherModel.js')

const TIMEZONE = process.env.TIMEZONE || 'Europe/Paris';

// Parses the three measurements sent by a device. Returns null if one is missing or is
// not a number (the DHT11 returns NaN when a read fails).
const parseReading = ({ lighting, temperature, humidity }) => {
    const values = [lighting, temperature, humidity].map((v) =>
        v === undefined || v === null || v === '' ? NaN : Number(v));
    if (values.some((v) => !Number.isFinite(v))) return null;
    return { lighting: values[0], temperature: values[1], humidity: values[2] };
};

// Today's date (YYYY-MM-DD) and weekday name in the configured time zone.
const today = () => {
    const now = new Date();
    return {
        date: new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(now),
        dayname: new Intl.DateTimeFormat('en-US', { timeZone: TIMEZONE, weekday: 'long' }).format(now),
    };
};

// Folds a live reading into today's history entry (running average), creating it on the
// first reading of the day. This is what fills the "Last week's history" screen.
const addToDailyHistory = async (reading) => {
    const { date, dayname } = today();
    const day = await forecastWeatherModel.findOne({ date });

    if (!day) {
        return forecastWeatherModel.create({
            date,
            dayname,
            lighting: reading.lighting.toFixed(0),
            temperature: reading.temperature.toFixed(1),
            humidity: reading.humidity.toFixed(1),
            samples: 1,
        });
    }

    const n = day.samples || 1;
    const average = (previous, value, digits) =>
        ((Number(previous) * n + value) / (n + 1)).toFixed(digits);

    day.lighting = average(day.lighting, reading.lighting, 0);
    day.temperature = average(day.temperature, reading.temperature, 1);
    day.humidity = average(day.humidity, reading.humidity, 1);
    day.samples = n + 1;
    return day.save();
};

// Stores a daily summary (day name + light, temperature, humidity) in the history.
// Optional: the history is also built automatically from the live readings.
module.exports.weatherInput = async (req, res, next)=>{

    const reading = parseReading(req.body);
    if (!reading) {
        return next(createError(400, 'lighting, temperature and humidity must be numbers'));
    }

    try{
        const weatherSave = await forecastWeatherModel.create({
            dayname: req.body.dayname,
            date: req.body.date,
            lighting: String(reading.lighting),
            temperature: String(reading.temperature),
            humidity: String(reading.humidity),
        })
        res.status(201).json({weatherSave})

    }catch(error){
        console.log(error)
        next(createError(500, 'Internal Server Error'))
    }
}

// Returns the last 7 daily summaries, oldest first ("Last week's history" screen).
module.exports.forecastWeather = async(req, res, next)=>{

    try{
        const data = await forecastWeatherModel.find().sort({_id: -1}).limit(7)
        res.json({data: data.reverse()})
    }catch(error){
        console.log(error)
        next(createError(500, 'Internal Server Error'))
    }
}

// Stores a live reading sent by the sensor device and adds it to today's history.
module.exports.currentWeatherInput = async (req, res, next)=>{

    const reading = parseReading(req.body);
    if (!reading) {
        return next(createError(400, 'lighting, temperature and humidity must be numbers'));
    }

    try{
        const weatherSave = await currentWeatherModel.create({
            lighting: String(reading.lighting),
            temperature: String(reading.temperature),
            humidity: String(reading.humidity),
        })
        const day = await addToDailyHistory(reading);
        res.status(201).json({weatherSave, day})

    }catch(error){
        console.log(error)
        next(createError(500, 'Internal Server Error'))
    }
}

// Returns the most recent live reading (as a one-element array).
module.exports.currentWeather = async(req, res, next)=>{
    try{

        const data = await currentWeatherModel.find().sort({_id: -1}).limit(1);
        res.json({data: data})

    }catch(error){
        console.log(error)
        next(createError(500, 'Internal Server Error'))
    }
}
