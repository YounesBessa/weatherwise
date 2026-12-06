import { api, call } from './config';

// Latest reading of the signed-in user's home: { data: [reading], device }
export const currentWeather = () => call(api.get('/current-weather'));

// Readings of the last `hours`, averaged per 15 min: { data: [{ time, temperature, humidity, lighting }] }
export const recentReadings = (hours = 24) => call(api.get('/readings', { params: { hours } }));

// Daily summaries, oldest first: { data: [{ date, dayname, temperature, minTemperature, ... }] }
export const dailyHistory = (days = 7) => call(api.get('/forecast-weather', { params: { days } }));
