const mongoose = require('mongoose');

// One document per day. Filled automatically from the live readings (running average,
// see controller/weatherController.js) or posted directly to /weather-input.
const forecastWeatherModel = mongoose.Schema({

    // Calendar day in the configured time zone (YYYY-MM-DD). Empty for summaries
    // posted manually to /weather-input without a date.
    date: {
        type: String,
        index: true,
    },
    dayname: {
        type : String,
        max : 20,
    },
    lighting : {
        type: String,
        max : 10,
    },
    temperature : {
        type: String,
        max : 10,
    },
    humidity : {
        type: String,
        max : 10,
    },
    // Number of live readings averaged into this day.
    samples: {
        type: Number,
        default: 0,
    }

},{timestamps :true });

module.exports = mongoose.model('histories', forecastWeatherModel);
