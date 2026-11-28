// publicLimiter: routes without a login get a stricter limit of their own (config.rateLimit.public)
const express = require('express');
const request = require('supertest');
const config = require('../../src/configs/app.config');

// Before the middleware loads: it reads the limit then
config.rateLimit.public.max = 3;
const { publicLimiter } = require('../../src/middlewares/rate-limit.middleware');
const languageMiddleware = require('../../src/middlewares/language.middleware');

describe('publicLimiter', () => {
    test('allows the configured number of requests per IP, then answers 429 in the response shape', async () => {
        const app = express();
        // As in app.js: its message is in the request's language
        app.use(languageMiddleware);
        app.get('/verify/:code', publicLimiter, (req, res) => res.json({ ok: true }));

        const statuses = [];
        for (let i = 0; i < 4; i += 1) {
            statuses.push((await request(app).get('/verify/abc')).status);
        }
        const refused = await request(app).get('/verify/abc');

        expect(statuses).toEqual([200, 200, 200, 429]);
        expect(refused.body).toEqual({ success: false, message: 'Too many requests from this IP, please try again later' });
    });
});
