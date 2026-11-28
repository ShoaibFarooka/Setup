const express = require('express');
const request = require('supertest');
const { uploadFile } = require('../../src/middlewares/upload.middleware');
const { validateFile } = require('../../src/middlewares/validation.middleware');
const errorHandler = require('../../src/middlewares/error-handler.middleware');
const languageMiddleware = require('../../src/middlewares/language.middleware');
const arabic = require('../../src/locales/ar.json');

// A small app with one upload route, the way a real route would use the middleware
const makeApp = (options, { required = true } = {}) => {
    const app = express();
    // As in app.js: messages in the request's language (Accept-Language)
    app.use(languageMiddleware);
    app.post('/upload', uploadFile('file', options), validateFile({ required }), (req, res) => {
        res.json({ name: req.file?.originalname ?? null, size: req.file?.size ?? null, type: req.file?.mimetype ?? null });
    });
    app.use(errorHandler);
    return app;
};

const png = Buffer.from('89504e470d0a1a0a', 'hex');

describe('uploadFile + validateFile', () => {
    test('an allowed file reaches the route in memory', async () => {
        const res = await request(makeApp()).post('/upload').attach('file', png, { filename: 'logo.png', contentType: 'image/png' });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ name: 'logo.png', size: png.length, type: 'image/png' });
    });

    test('a file of another type -> 400 naming the allowed types', async () => {
        const res = await request(makeApp({ types: ['image/png'] })).post('/upload')
            .attach('file', Buffer.from('hello'), { filename: 'note.txt', contentType: 'text/plain' });

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ success: false, message: 'File type not allowed (allowed: image/png)' });
    });

    // Multer's own message ("Unexpected field") is English only: the answer is a translated one
    test('a file in another field -> 400 in the language the request asks for', async () => {
        const res = await request(makeApp()).post('/upload').set('Accept-Language', 'ar')
            .attach('picture', png, { filename: 'logo.png', contentType: 'image/png' });

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ success: false, message: arabic.errors.uploadInvalid });
    });

    // The declared type is only a claim: a renamed file of another kind is refused
    test('a file whose content is not what its type says -> 400', async () => {
        const res = await request(makeApp()).post('/upload')
            .attach('file', Buffer.from('<html><script>alert(1)</script></html>'), { filename: 'photo.png', contentType: 'image/png' });

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ success: false, message: 'File content does not match its type' });
    });

    // PDFs are checked too (validateFile allows images only, so a PDF route uses uploadFile alone)
    test('a PDF passes the content check only when it really is one', async () => {
        const app = express();
        app.post('/upload', uploadFile('file', { types: ['application/pdf'] }), (req, res) => res.json({ type: req.file.mimetype }));
        app.use(errorHandler);

        const real = await request(app).post('/upload').attach('file', Buffer.from('%PDF-1.7 test', 'latin1'), { filename: 'report.pdf', contentType: 'application/pdf' });
        const fake = await request(app).post('/upload').attach('file', Buffer.from('MZ executable'), { filename: 'report.pdf', contentType: 'application/pdf' });

        expect(real.status).toBe(200);
        expect(real.body).toEqual({ type: 'application/pdf' });
        expect(fake.status).toBe(400);
    });

    test('a file over the size limit -> 400', async () => {
        const big = Buffer.alloc(1.5 * 1024 * 1024);
        const res = await request(makeApp({ maxSizeMb: 1 })).post('/upload').attach('file', big, { filename: 'big.png', contentType: 'image/png' });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
    });

    test('a required file that is missing -> 400', async () => {
        const res = await request(makeApp()).post('/upload').field('note', 'no file');

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ success: false, message: 'File upload is mandatory' });
    });

    test('an optional file may be left out', async () => {
        const res = await request(makeApp({}, { required: false })).post('/upload').field('note', 'no file');

        expect(res.status).toBe(200);
        expect(res.body.name).toBeNull();
    });
});
