// Simulated WeatherWise sensor: posts a realistic reading to the API every minute, like
// the firmware does, using a device API key.
//
//   npm run simulate                 (defaults: local API, demo device key)
//   npm run simulate -- --once       (send a single reading and exit)
//
// Environment:
//   SIMULATOR_API_URL   API base URL including /api/v1   (default http://localhost:5000/api/v1)
//   DEVICE_API_KEY      key of the device to post as     (default: the demo device key)
//   SIMULATOR_INTERVAL  milliseconds between readings     (default 60000)
require('dotenv').config({ quiet: true });

const { DEMO, climateAt } = require('./demoData.js');

const API_URL = (process.env.SIMULATOR_API_URL || `http://localhost:${process.env.PORT || 5000}/api/v1`).replace(/\/$/, '');
const KEY = process.env.DEVICE_API_KEY || DEMO.deviceKey;
const INTERVAL = Number(process.env.SIMULATOR_INTERVAL) || 60000;
const TIMEZONE = process.env.SIMULATOR_TIMEZONE || DEMO.home.timezone;

const send = async () => {
    const reading = climateAt(new Date(), TIMEZONE);
    try {
        const res = await fetch(`${API_URL}/current-weather`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-api-key': KEY },
            body: JSON.stringify(reading),
        });
        const status = res.ok ? 'sent' : `rejected (${res.status} ${(await res.json().catch(() => ({}))).errorMessage || ''})`;
        console.log(`${new Date().toISOString()}  ${reading.temperature} °C  ${reading.humidity} %  ${reading.lighting} lx  ${status}`);
    } catch (error) {
        console.log(`${new Date().toISOString()}  API unreachable (${error.cause?.code || error.message}), will retry`);
    }
};

console.log(`Simulated sensor posting to ${API_URL} every ${INTERVAL / 1000} s`);
send();
if (!process.argv.includes('--once')) {
    setInterval(send, INTERVAL);
}
