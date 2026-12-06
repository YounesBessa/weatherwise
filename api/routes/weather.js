const express = require('express');

const { weatherInput, forecastWeather, currentWeather, currentWeatherInput, readings } = require('../controller/weatherController');
const { verifyDevice, withHome } = require('../middleware/auth');
const { ingestLimiter } = require('../middleware/security');

module.exports = () => {
    const router = express.Router();
    const limit = ingestLimiter();

    // Sensors (x-api-key of a registered device)
    router.post('/current-weather', limit, verifyDevice, currentWeatherInput);
    router.post('/weather-input', limit, verifyDevice, weatherInput);

    // Dashboard (auth cookie): data of the signed-in user's home only
    router.get('/current-weather', withHome, currentWeather);
    router.get('/readings', withHome, readings);
    router.get('/forecast-weather', withHome, forecastWeather);
    return router;
};
