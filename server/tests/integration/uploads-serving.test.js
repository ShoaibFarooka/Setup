// /uploads: stored files served by the real app (app.js), with headers that keep them safe to show
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const request = require('supertest');
const config = require('../../src/configs/app.config');

// Before the app loads: it serves this folder
config.uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uploads-serving-test-'));
const app = require('../../src/app');
const { createFileStorage } = require('../../src/utils/file-storage.util');

const png = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3]);

afterAll(() => fs.rmSync(config.uploadsDir, { recursive: true, force: true }));

describe('GET /uploads', () => {
    test('a stored file: its type, cached a year, and showable by the client on another origin', async () => {
        const avatars = createFileStorage('avatars');
        const name = await avatars.save({ buffer: png });

        const res = await request(app).get(avatars.url(name));

        expect(res.status).toBe(200);
        expect(res.headers['content-type']).toBe('image/png');
        expect(res.headers['cache-control']).toBe('public, max-age=31536000, immutable');
        expect(res.headers['cross-origin-resource-policy']).toBe('same-site');
        // helmet still tells browsers not to guess another type
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(Buffer.from(res.body)).toEqual(png);
    });

    test('no folder listings, no hidden files, nothing outside the folder', async () => {
        fs.mkdirSync(path.join(config.uploadsDir, 'avatars'), { recursive: true });
        fs.writeFileSync(path.join(config.uploadsDir, 'avatars', '.secret'), 'x');

        expect((await request(app).get('/uploads/avatars/')).status).toBe(404);
        expect((await request(app).get('/uploads/avatars/.secret')).status).not.toBe(200);
        expect((await request(app).get('/uploads/../package.json')).status).toBe(404);
        expect((await request(app).get('/uploads/avatars/missing.png')).status).toBe(404);
    });
});
