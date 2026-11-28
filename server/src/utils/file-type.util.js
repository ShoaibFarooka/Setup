// A file's type from its first bytes. The type a browser declares (multer's mimetype) is only a claim: a renamed file
// of another kind must never be stored or served as what it claims to be.
const SIGNATURES = [
    ['image/png', (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))],
    ['image/jpeg', (b) => b.length >= 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF],
    ['image/webp', (b) => b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'],
    ['image/gif', (b) => b.length >= 6 && ['GIF87a', 'GIF89a'].includes(b.toString('latin1', 0, 6))],
    ['application/pdf', (b) => b.length >= 5 && b.toString('latin1', 0, 5) === '%PDF-'],
];

// The types detectFileType can recognise; an upload of one of them must really be one
const CHECKED_TYPES = SIGNATURES.map(([type]) => type);

const detectFileType = (buffer) => SIGNATURES.find(([, matches]) => matches(buffer))?.[0] ?? null;

module.exports = { detectFileType, CHECKED_TYPES };
