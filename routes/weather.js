const router = require('express').Router();
const {weatherInput, forecastWeather, currentWeather, currentWeatherInput} = require('../controller/weatherController')
const { verifySensor } = require('../middleware/auth')

// Daily summaries shown on the "History" screen
router.post('/weather-input', verifySensor, weatherInput);
router.get('/forecast-weather',  forecastWeather);

// Live readings shown on the home screen
router.post('/current-weather', verifySensor, currentWeatherInput);
router.get('/current-weather' , currentWeather)

module.exports = router;
