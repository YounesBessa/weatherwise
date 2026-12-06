require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const { createApp } = require('./app.js');

for (const name of ['SECRET_KEY', 'DB_URL']) {
    if (!process.env[name]) {
        console.error(`${name} is not set, see .env.example`);
        process.exit(1);
    }
}

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.DB_URL, { dbName: process.env.DB_NAME || 'weatherwisedb' })
    .then(() => console.log('MongoDB connected'))
    .catch((error) => {
        console.error('MongoDB connection failed:', error.message);
        process.exit(1);
    });

createApp().listen(PORT, (error) => {
    if (error) throw error;
    console.log(`WeatherWise API listening on port ${PORT}${process.env.APP_DEMO === '1' ? ' (demo mode)' : ''}`);
});
