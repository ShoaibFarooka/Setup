const multer = require('multer');
const { AppError } = require('../utils/app-error.util');
const { detectFileType, CHECKED_TYPES } = require('../utils/file-type.util');

const MB = 1024 * 1024;

// Reads one file from a multipart/form-data request into memory (req.file: { buffer, mimetype, size, originalname }).
// Memory, not disk: nothing is written unless the route decides where the file goes (a cloud bucket, a folder,
// the database), and the size limit stops large files before they are read completely.
// Use before validateFile:  uploadFile('avatar', { maxSizeMb: 2, types: ['image/png', 'image/jpeg'] }), validateFile(...)
// Files that are too large or of another type are refused with a 400 (the error handler formats MulterError too).
// The declared type is then checked against the file's content: a PNG, JPEG, WebP, GIF or PDF must really be one
// (a renamed file of another kind is refused). Other types have no check, so a route accepting them must not trust them.
const uploadFile = (field, options = {}) => [readFile(field, options), checkContent];

// The file's first bytes must match the type the browser declared
const checkContent = (req, res, next) => {
    const { file } = req;
    if (file && CHECKED_TYPES.includes(file.mimetype) && detectFileType(file.buffer) !== file.mimetype) {
        return next(new AppError('errors.fileContentInvalid', 400));
    }
    next();
};

const readFile = (field, { maxSizeMb = 10, types = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] } = {}) => multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxSizeMb * MB, files: 1 },
    fileFilter: (req, file, callback) => {
        if (types.includes(file.mimetype)) {
            return callback(null, true);
        }
        callback(new AppError('errors.fileTypeNotAllowedList', 400, { values: { types: types.join(', ') } }));
    },
}).single(field);

module.exports = { uploadFile };
