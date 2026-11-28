const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const config = require('../../../src/configs/app.config');
const { createFileStorage } = require('../../../src/utils/file-storage.util');

const png = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3]);

describe('file-storage.util', () => {
    let original;
    beforeEach(() => {
        original = config.uploadsDir;
        config.uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'file-storage-test-'));
    });
    afterEach(() => {
        fs.rmSync(config.uploadsDir, { recursive: true, force: true });
        config.uploadsDir = original;
    });

    test('saves under a random name in its own folder, with the extension of the real type', async () => {
        const avatars = createFileStorage('avatars');

        const first = await avatars.save({ buffer: png, originalname: '../../evil.png' });
        const second = await avatars.save({ buffer: png, originalname: 'same.png' });

        expect(first).toMatch(/^[a-f\d]{32}\.png$/);
        expect(second).not.toBe(first);
        expect(fs.readFileSync(path.join(config.uploadsDir, 'avatars', first))).toEqual(png);
        expect(avatars.url(first)).toBe(`/uploads/avatars/${first}`);
    });

    test('content of no known type is refused, whatever it claims to be', async () => {
        await expect(createFileStorage('avatars').save({ buffer: Buffer.from('<svg onload=x>'), mimetype: 'image/png' }))
            .rejects.toMatchObject({ statusCode: 400 });
    });

    test('dataUri gives a stored file for a PDF; a missing one is null', async () => {
        const avatars = createFileStorage('avatars');
        const name = await avatars.save({ buffer: png });

        expect(await avatars.dataUri(name)).toBe(`data:image/png;base64,${png.toString('base64')}`);
        await avatars.remove(name);
        expect(await avatars.dataUri(name)).toBeNull();
        // Removing again is fine
        await expect(avatars.remove(name)).resolves.toBeUndefined();
    });

    // A name from a request or the database must never reach another file
    test.each(['../secret.png', 'avatars/../../x.png', 'x.png', `${'a'.repeat(32)}.exe`, '', null])('a name it did not make (%p) is ignored', async (name) => {
        const avatars = createFileStorage('avatars');
        const outside = path.join(config.uploadsDir, 'secret.png');
        fs.writeFileSync(outside, png);

        await avatars.remove(name);

        expect(avatars.url(name)).toBeNull();
        expect(await avatars.dataUri(name)).toBeNull();
        expect(fs.existsSync(outside)).toBe(true);
    });

    test.each(['../up', 'Avatars', 'a/b', ''])('a folder name other than plain lowercase (%p) is refused', (kind) => {
        expect(() => createFileStorage(kind)).toThrow('Invalid storage kind');
    });
});
