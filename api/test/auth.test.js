import { describe, it, expect, afterEach } from 'vitest';
import { createApp, request, signUp, ORIGIN } from './helpers.js';

describe('registration', () => {
    it('creates the account, a home and an httpOnly auth cookie (no token in the body)', async () => {
        const { agent, res } = await signUp();
        expect(res.status).toBe(201);
        expect(res.body.token).toBeUndefined();
        const cookie = res.headers['set-cookie'].join(';');
        expect(cookie).toMatch(/authToken=/);
        expect(cookie).toMatch(/HttpOnly/);
        expect(cookie).toMatch(/SameSite=Lax/);

        const me = await agent.get('/api/v1/me');
        expect(me.status).toBe(200);
        expect(me.body.user.userName).toBe('Alice');
        expect(me.body.home.name).toBe('My home');
    });

    it('requires the terms and conditions to be accepted', async () => {
        const { res } = await signUp(undefined, { acceptTerms: false });
        expect(res.status).toBe(400);
        expect(res.body.errorMessage).toMatch(/terms/i);
    });

    it('rejects short passwords and duplicate emails', async () => {
        const short = await signUp(undefined, { password: 'abc', confirmPassword: 'abc' });
        expect(short.res.status).toBe(400);
        const first = await signUp(undefined, { email: 'same@example.com' });
        expect(first.res.status).toBe(201);
        const second = await signUp(undefined, { email: 'SAME@example.com' });
        expect(second.res.status).toBe(409);
    });
});

describe('login', () => {
    afterEach(() => {
        delete process.env.LOGIN_RATE_LIMIT;
        delete process.env.COOKIE_SAMESITE;
    });

    it('signs in, then signs out', async () => {
        const { body } = await signUp();
        const agent = request.agent(createApp());
        const login = await agent.post('/api/v1/login').set('Origin', ORIGIN)
            .send({ email: body.email, password: body.password });
        expect(login.status).toBe(200);
        expect((await agent.get('/api/v1/me')).status).toBe(200);

        await agent.post('/api/v1/logout').set('Origin', ORIGIN);
        expect((await agent.get('/api/v1/me')).status).toBe(401);
    });

    it('uses the same message for an unknown email and a wrong password', async () => {
        const { body } = await signUp();
        const app = createApp();
        const wrongPass = await request(app).post('/api/v1/login').send({ email: body.email, password: 'nope-nope' });
        const unknown = await request(app).post('/api/v1/login').send({ email: 'x@example.com', password: 'nope-nope' });
        expect(wrongPass.status).toBe(401);
        expect(unknown.body.errorMessage).toBe(wrongPass.body.errorMessage);
    });

    it('rate limits failed attempts', async () => {
        process.env.LOGIN_RATE_LIMIT = '3';
        const app = createApp();
        const statuses = [];
        for (let i = 0; i < 4; i++) {
            const res = await request(app).post('/api/v1/login').send({ email: 'x@example.com', password: 'wrong-pass' });
            statuses.push(res.status);
        }
        expect(statuses).toEqual([401, 401, 401, 429]);
    });

    it('marks the cookie SameSite=None; Secure for a cross-site deployment', async () => {
        process.env.COOKIE_SAMESITE = 'none';
        const { res } = await signUp();
        const cookie = res.headers['set-cookie'].join(';');
        expect(cookie).toMatch(/SameSite=None/);
        expect(cookie).toMatch(/Secure/);
    });
});

describe('CSRF protection', () => {
    it('rejects state-changing requests from another origin', async () => {
        const { agent } = await signUp();
        const res = await agent.put('/api/v1/me').set('Origin', 'https://evil.example').send({ userName: 'Mallory' });
        expect(res.status).toBe(403);
    });

    it('does not parse form-encoded bodies', async () => {
        const res = await request(createApp()).post('/api/v1/login')
            .type('form').send('email=a@example.com&password=whatever');
        expect(res.status).toBe(400);
    });
});

describe('account', () => {
    afterEach(() => {
        delete process.env.APP_DEMO;
    });

    it('updates the profile and the password', async () => {
        const { agent, body } = await signUp();
        const profile = await agent.put('/api/v1/me').set('Origin', ORIGIN).send({ userName: 'Alice B.' });
        expect(profile.body.user.userName).toBe('Alice B.');

        const wrong = await agent.put('/api/v1/me/password').set('Origin', ORIGIN)
            .send({ password: 'not-it', newPassword: 'new-password-1' });
        expect(wrong.status).toBe(400);
        const ok = await agent.put('/api/v1/me/password').set('Origin', ORIGIN)
            .send({ password: body.password, newPassword: 'new-password-1' });
        expect(ok.status).toBe(200);
    });

    it('protects the demo account in demo mode', async () => {
        process.env.APP_DEMO = '1';
        const { agent } = await signUp(undefined, { email: 'demo@example.com' });
        const res = await agent.put('/api/v1/me/password').set('Origin', ORIGIN)
            .send({ password: 'correct-horse', newPassword: 'hijacked-1' });
        expect(res.status).toBe(403);
    });
});
