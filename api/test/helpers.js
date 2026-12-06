import { createRequire } from 'node:module';
import request from 'supertest';

const require = createRequire(import.meta.url);
const { createApp } = require('../app.js');

export { require };

export const ORIGIN = 'http://localhost:3000';

// Registers a user and returns a supertest agent that keeps the auth cookie.
export async function signUp(app = createApp(), overrides = {}) {
    const agent = request.agent(app);
    const body = {
        userName: 'Alice',
        email: `alice${Math.random().toString(36).slice(2, 8)}@example.com`,
        password: 'correct-horse',
        confirmPassword: 'correct-horse',
        acceptTerms: true,
        ...overrides,
    };
    const res = await agent.post('/api/v1/register').set('Origin', ORIGIN).send(body);
    return { agent, res, body, app };
}

// Adds a device to the agent's home and returns its API key.
export async function addDevice(agent, name = 'Living room') {
    const res = await agent.post('/api/v1/devices').set('Origin', ORIGIN).send({ name });
    return res.body.apiKey;
}

export { createApp, request };
