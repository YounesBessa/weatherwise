// Shared test setup: an in-memory MongoDB (mongodb-memory-server) and test env vars.
// Everything is loaded with require() so the tests share the app's mongoose instance.
import { createRequire } from 'node:module';
import { beforeAll, afterAll, beforeEach } from 'vitest';

const require = createRequire(import.meta.url);
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.SECRET_KEY = 'test-secret';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.TIMEZONE = 'Europe/Paris';

let mongo;

beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'weatherwise-test' });
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
}, 120_000);

beforeEach(async () => {
    await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
});
