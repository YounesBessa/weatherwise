import { describe, it, expect } from 'vitest';
import { createApp, request, signUp, addDevice, ORIGIN } from './helpers.js';

const reading = { lighting: 320, temperature: 21.4, humidity: 48 };

describe('device ingestion', () => {
    it('requires a valid device key', async () => {
        const app = createApp();
        const missing = await request(app).post('/api/v1/current-weather').send(reading);
        expect(missing.status).toBe(401);
        const wrong = await request(app).post('/api/v1/current-weather').set('x-api-key', 'ww_nope').send(reading);
        expect(wrong.status).toBe(401);
    });

    it('stores readings for the device home and builds the daily history', async () => {
        const { agent, app } = await signUp();
        const key = await addDevice(agent);
        expect(key).toMatch(/^ww_/);

        for (const temperature of [20, 22]) {
            const res = await request(app).post('/api/v1/current-weather').set('x-api-key', key)
                .send({ ...reading, temperature, lightRaw: 612 });
            expect(res.status).toBe(201);
        }

        const current = await agent.get('/api/v1/current-weather');
        expect(current.body.data[0]).toMatchObject({ temperature: 22, humidity: 48, lighting: 320, lightRaw: 612 });
        expect(current.body.device.name).toBe('Living room');

        const history = await agent.get('/api/v1/forecast-weather');
        expect(history.body.data).toHaveLength(1);
        expect(history.body.data[0]).toMatchObject({ temperature: 21, minTemperature: 20, maxTemperature: 22, samples: 2 });

        const devices = await agent.get('/api/v1/devices');
        expect(devices.body.data[0].lastSeenAt).toBeTruthy();
    });

    it('rejects NaN and out-of-range values', async () => {
        const { agent, app } = await signUp();
        const key = await addDevice(agent);
        for (const body of [{ ...reading, temperature: 'nan' }, { ...reading, humidity: 140 }, { lighting: 1 }]) {
            const res = await request(app).post('/api/v1/current-weather').set('x-api-key', key).send(body);
            expect(res.status).toBe(400);
        }
    });

    it('dates buffered readings with their age', async () => {
        const { agent, app } = await signUp();
        const key = await addDevice(agent);
        const twoDays = 2 * 24 * 3600;
        await request(app).post('/api/v1/current-weather').set('x-api-key', key).send({ ...reading, age: twoDays }).expect(201);
        await request(app).post('/api/v1/current-weather').set('x-api-key', key).send(reading).expect(201);

        const history = await agent.get('/api/v1/forecast-weather?days=7');
        expect(history.body.data).toHaveLength(2);

        const tooOld = await request(app).post('/api/v1/current-weather').set('x-api-key', key)
            .send({ ...reading, age: 30 * 24 * 3600 });
        expect(tooOld.status).toBe(400);
    });

    it('stops accepting a key after it is rotated', async () => {
        const { agent, app } = await signUp();
        const oldKey = await addDevice(agent);
        const { body } = await agent.get('/api/v1/devices');
        const rotated = await agent.post(`/api/v1/devices/${body.data[0].id}/rotate-key`).set('Origin', ORIGIN);
        expect(rotated.body.apiKey).not.toBe(oldKey);
        await request(app).post('/api/v1/current-weather').set('x-api-key', oldKey).send(reading).expect(401);
        await request(app).post('/api/v1/current-weather').set('x-api-key', rotated.body.apiKey).send(reading).expect(201);
    });
});

describe('reading the data', () => {
    it('requires authentication', async () => {
        const app = createApp();
        for (const path of ['/current-weather', '/forecast-weather', '/readings']) {
            expect((await request(app).get(`/api/v1${path}`)).status).toBe(401);
        }
    });

    it('only returns the data of the signed-in user home', async () => {
        const alice = await signUp();
        const bob = await signUp(alice.app, { userName: 'Bob' });
        const aliceKey = await addDevice(alice.agent);
        await request(alice.app).post('/api/v1/current-weather').set('x-api-key', aliceKey).send(reading).expect(201);

        expect((await alice.agent.get('/api/v1/current-weather')).body.data).toHaveLength(1);
        expect((await bob.agent.get('/api/v1/current-weather')).body.data).toHaveLength(0);
        expect((await bob.agent.get('/api/v1/forecast-weather')).body.data).toHaveLength(0);

        const aliceDevices = await alice.agent.get('/api/v1/devices');
        const steal = await bob.agent.delete(`/api/v1/devices/${aliceDevices.body.data[0].id}`).set('Origin', ORIGIN);
        expect(steal.status).toBe(404);
    });

    it('returns bucketed readings for the chart', async () => {
        const { agent, app } = await signUp();
        const key = await addDevice(agent);
        await request(app).post('/api/v1/current-weather').set('x-api-key', key).send(reading).expect(201);
        await request(app).post('/api/v1/current-weather').set('x-api-key', key).send({ ...reading, age: 3 * 3600 }).expect(201);
        const res = await agent.get('/api/v1/readings?hours=24');
        expect(res.body.binMinutes).toBe(15);
        expect(res.body.data).toHaveLength(2);
    });
});

describe('home settings', () => {
    it('stores the city shown on the dashboard and validates the time zone', async () => {
        const { agent } = await signUp();
        const ok = await agent.put('/api/v1/home').set('Origin', ORIGIN).send({ name: 'Flat', city: 'Lyon', country: 'France' });
        expect(ok.body.home).toMatchObject({ name: 'Flat', city: 'Lyon', country: 'France' });
        const bad = await agent.put('/api/v1/home').set('Origin', ORIGIN).send({ timezone: 'Mars/Olympus' });
        expect(bad.status).toBe(400);
    });
});
