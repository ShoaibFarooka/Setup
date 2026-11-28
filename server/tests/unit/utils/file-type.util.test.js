const { detectFileType } = require('../../../src/utils/file-type.util');

const bytes = (...values) => Buffer.from(values);

describe('file-type.util detectFileType', () => {
    test.each([
        ['image/png', bytes(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0)],
        ['image/jpeg', bytes(0xFF, 0xD8, 0xFF, 0xE0)],
        ['image/webp', Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')],
        ['image/gif', Buffer.from('GIF89a...', 'latin1')],
        ['application/pdf', Buffer.from('%PDF-1.7', 'latin1')],
    ])('recognises %s by its first bytes', (type, buffer) => {
        expect(detectFileType(buffer)).toBe(type);
    });

    test('anything else (text, a script, too short) is not recognised', () => {
        expect(detectFileType(Buffer.from('<script>alert(1)</script>'))).toBeNull();
        expect(detectFileType(bytes(0x89, 0x50))).toBeNull();
        expect(detectFileType(Buffer.alloc(0))).toBeNull();
    });
});
