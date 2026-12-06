// Wipes the database and creates the demo account with 30 days of readings.
//
//   npm run seed                 (or npm run demo:reset, e.g. from a nightly cron)
//   node scripts/seed.js --if-empty   (only seeds a database without users: first start)
//
// It deletes ALL users, homes, devices and readings, so it only runs when APP_DEMO=1 or
// with --force.
require('dotenv').config({ quiet: true });

const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

const userModel = require('../models/userModel.js');
const homeModel = require('../models/homeModel.js');
const deviceModel = require('../models/deviceModel.js');
const readingModel = require('../models/readingModel.js');
const dailyHistoryModel = require('../models/dailyHistoryModel.js');
const { hashDeviceKey, keyPrefix } = require('../lib/deviceKey.js');
const { dayOf } = require('../lib/time.js');
const { DEMO, climateAt } = require('./demoData.js');

const DAYS = Number(process.env.SEED_DAYS) || 30;
const STEP_MINUTES = 10;

const seed = async () => {
    if (process.env.APP_DEMO !== '1' && !process.argv.includes('--force')) {
        console.error('This wipes the whole database. Set APP_DEMO=1 or pass --force.');
        process.exit(1);
    }
    if (!process.env.DB_URL) {
        console.error('DB_URL is not set, see .env.example');
        process.exit(1);
    }

    await mongoose.connect(process.env.DB_URL, { dbName: process.env.DB_NAME || 'weatherwisedb' });
    if (process.argv.includes('--if-empty') && await userModel.exists({})) {
        console.log('The database already has users, nothing to seed.');
        return mongoose.disconnect();
    }
    const models = [userModel, homeModel, deviceModel, readingModel, dailyHistoryModel];
    await Promise.all(models.map((model) => model.deleteMany({})));
    await Promise.all(models.map((model) => model.syncIndexes()));

    const user = await userModel.create({
        userName: DEMO.userName,
        email: DEMO.email,
        password: await bcrypt.hash(DEMO.password, 10),
        termsAcceptedAt: new Date(),
    });
    const home = await homeModel.create({ owner: user._id, ...DEMO.home });
    const now = new Date();
    const device = await deviceModel.create({
        home: home._id,
        name: DEMO.deviceName,
        keyHash: hashDeviceKey(DEMO.deviceKey),
        keyPrefix: keyPrefix(DEMO.deviceKey),
        lastSeenAt: now,
    });

    // One reading every 10 minutes, from DAYS days ago until now.
    const step = STEP_MINUTES * 60 * 1000;
    const start = Math.ceil((now.getTime() - DAYS * 86400000) / step) * step;
    const readings = [];
    const days = new Map();
    for (let t = start; t <= now.getTime(); t += step) {
        const measuredAt = new Date(t);
        const values = climateAt(measuredAt, home.timezone);
        readings.push({ home: home._id, device: device._id, measuredAt, ...values });

        const { date, dayname } = dayOf(measuredAt, home.timezone);
        const day = days.get(date) || {
            home: home._id, date, dayname, samples: 0, sumLighting: 0, sumTemperature: 0, sumHumidity: 0,
            minTemperature: Infinity, maxTemperature: -Infinity, maxLighting: 0,
        };
        day.samples += 1;
        day.sumLighting += values.lighting;
        day.sumTemperature += values.temperature;
        day.sumHumidity += values.humidity;
        day.minTemperature = Math.min(day.minTemperature, values.temperature);
        day.maxTemperature = Math.max(day.maxTemperature, values.temperature);
        day.maxLighting = Math.max(day.maxLighting, values.lighting);
        days.set(date, day);
    }
    await readingModel.insertMany(readings);
    await dailyHistoryModel.insertMany([...days.values()]);

    console.log(`Demo data ready: ${DEMO.email} / ${DEMO.password}, ${readings.length} readings over ${days.size} days.`);
    await mongoose.disconnect();
};

seed().catch(async (error) => {
    console.error(error);
    await mongoose.disconnect();
    process.exit(1);
});
