const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const config = require('../configs/app.config');
const { AppError } = require('./app-error.util');
const { detectFileType } = require('./file-type.util');

// Files people upload, kept on disk: config.uploadsDir/<kind>/<32 random hex>.<ext>, served at /uploads/<kind>/<name>
// (app.js). Random names: nobody can guess another file, and a new file never overwrites one that something old
// (a printed document, a cached page) still shows. Never the uploaded file's own name (it could be a path).
//
//   const avatars = createFileStorage('avatars');
//   const name = await avatars.save(req.file);   // after uploadFile(...): returns the stored name
//   avatars.url(name);                           // '/uploads/avatars/<name>' for the client (serverFileUrl there)
//   await avatars.remove(oldName);               // when nothing shows it any more
//   await avatars.dataUri(name);                 // for a PDF, which loads nothing from the network
const EXTENSIONS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };
const NAME_PATTERN = /^[a-f\d]{32}\.(png|jpg|webp|gif|pdf)$/;
const KIND_PATTERN = /^[a-z][a-z0-9-]*$/;

const createFileStorage = (kind) => {
    if (!KIND_PATTERN.test(kind)) {
        throw new Error(`Invalid storage kind: ${kind}`);
    }
    const dir = () => path.join(config.uploadsDir, kind);
    // Only names this storage made: a name from a request or the database can never point elsewhere
    const fileOf = (name) => (name && NAME_PATTERN.test(name) ? path.join(dir(), name) : null);

    return {
        dir,

        // The file's type comes from its content, not from what the browser declared (uploadFile checked they match)
        save: async (file) => {
            const type = detectFileType(file.buffer);
            if (!EXTENSIONS[type]) {
                throw new AppError('File content does not match its type', 400);
            }
            const name = `${crypto.randomBytes(16).toString('hex')}.${EXTENSIONS[type]}`;
            await fs.mkdir(dir(), { recursive: true });
            // wx: never replace an existing file
            await fs.writeFile(path.join(dir(), name), file.buffer, { flag: 'wx' });
            return name;
        },

        // A missing file is fine (already gone); a name this storage did not make is ignored
        remove: async (name) => {
            const file = fileOf(name);
            if (file) {
                await fs.rm(file, { force: true });
            }
        },

        url: (name) => (fileOf(name) ? `/uploads/${kind}/${name}` : null),

        // null when there is none or the file is gone, so a document shows a placeholder instead of failing
        dataUri: async (name) => {
            const file = fileOf(name);
            if (!file) {
                return null;
            }
            try {
                const buffer = await fs.readFile(file);
                const type = detectFileType(buffer);
                return type ? `data:${type};base64,${buffer.toString('base64')}` : null;
            } catch (err) {
                if (err.code === 'ENOENT') {
                    return null;
                }
                throw err;
            }
        },
    };
};

module.exports = { createFileStorage };
