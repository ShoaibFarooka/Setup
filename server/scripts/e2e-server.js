// npm run e2e:server
// The API for the client's end-to-end tests (Playwright starts it): a throwaway in-memory MongoDB with known
// test accounts (scripts/e2e-accounts.json), its own settings, port 5100. It never touches the development
// database and does not depend on server/.env. The accounts only ever exist in this temporary database.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { removeStaleMongoDirs } = require('../tests/helpers/stale-mongo-dirs');
const accounts = require('./e2e-accounts.json');

const PORT = 5100;
const CLIENT_ORIGIN = 'http://localhost:5300';
// One fixed database folder, emptied at every start: Playwright may end this process without letting it
// clean up (on Windows it is killed outright), and a fixed folder means at most one leftover, never a pile
const DB_PATH = path.join(os.tmpdir(), 'e2e-mongo-db');
// Emails are not sent: each one is written here as <recipient>.json (the newest per recipient), so the tests can
// read a reset link. client/e2e/fixtures.js reads the same folder.
const OUTBOX_PATH = path.join(os.tmpdir(), 'e2e-outbox');
// Uploaded files go here instead of server/uploads; emptied at every start like the database
const UPLOADS_PATH = path.join(os.tmpdir(), 'e2e-uploads');

const start = async () => {
    // Leftovers of earlier runs that were killed before they could clean up
    removeStaleMongoDirs();
    fs.rmSync(DB_PATH, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    fs.mkdirSync(DB_PATH, { recursive: true });
    fs.rmSync(OUTBOX_PATH, { recursive: true, force: true });
    fs.mkdirSync(OUTBOX_PATH, { recursive: true });
    fs.rmSync(UPLOADS_PATH, { recursive: true, force: true });
    const mongo = await MongoMemoryServer.create({ instance: { dbPath: DB_PATH } });

    // Set before the config loads; dotenv never overwrites variables that are already set
    Object.assign(process.env, {
        NODE_ENV: 'test',
        DOTENV_CONFIG_QUIET: 'true',
        PORT: String(PORT),
        HOST: '127.0.0.1',
        CORS_ORIGINS: CLIENT_ORIGIN,
        DB_URI: mongo.getUri(),
        ACCESS_TOKEN_SECRET: 'e2e-access-secret-at-least-32-characters-long',
        REFRESH_TOKEN_SECRET: 'e2e-refresh-secret-at-least-32-characters-long',
        // Enabled, so "forgot password" works; the transporter is replaced below, nothing reaches this host
        EMAIL_ENABLED: 'true',
        EMAIL_HOST: 'smtp.e2e.invalid',
        SENDER_EMAIL: 'no-reply@example.com',
        SENDER_EMAIL_PASSWORD: 'e2e-not-used',
        CLIENT_URL: CLIENT_ORIGIN,
        UPLOADS_DIR: UPLOADS_PATH,
        LOG_LEVEL: process.env.LOG_LEVEL || 'warn',
    });

    const mongoose = require('mongoose');
    const config = require('../src/configs/app.config');
    // The whole E2E run comes from one IP and makes more than the general limit's 1000 requests in 15 minutes, so the
    // last tests would be refused (429) and fail at login. Raised only here, before the app reads it; production stays
    // as it is.
    config.rateLimit.max = 10000;
    // Public pages are opened by screenshots, accessibility checks and flows alike: raised the same way
    config.rateLimit.public.max = 10000;
    // Failed logins (10 per IP in production): the wrong-password tests on every device, in both languages, and the
    // flows' refused logins reached 10, and after that every login of the run was refused. The limit itself is tested
    // by the server's own tests (tests/integration). The password-reset limits stay as in production.
    config.rateLimit.login.max = 1000;
    const connectDB = require('../src/database/connection');
    const userService = require('../src/services/user.service');
    const logger = require('../src/utils/logger.util');
    const transporter = require('../src/configs/email.config');
    transporter.sendMail = async (mail) => {
        fs.writeFileSync(path.join(OUTBOX_PATH, `${mail.to}.json`), JSON.stringify(mail));
        return { messageId: `e2e-${Date.now()}` };
    };
    const app = require('../src/app');

    await connectDB(config.databaseUri);
    for (const { role, ...account } of Object.values(accounts)) {
        await userService.createUser(account, role);
    }
    // Sample users for the admin list: 28 users with the accounts (more than one page; the E2E tests expect 28,
    // so remove one here when adding an account). One password hash for all and one insert, so the start stays
    // fast (hashing each would take seconds). Nobody logs in as them.
    const User = require('../src/models/user.model');
    const { hashPassword } = require('../src/utils/auth.util');
    const password = await hashPassword('E2e-Sample-Pass-1');
    // Fixed dates (midday UTC, the same day in every time zone): the lists show them, and a date that changes with
    // the day the tests run changes the screenshots (a masked cell still sets its column's width). The accounts are
    // the oldest, the samples one day apart and newer, so "Newest first" starts with Sample User 23.
    await User.collection.updateMany({}, { $set: { createdAt: new Date('2026-01-01T12:00:00Z') } });
    await User.insertMany(Array.from({ length: 23 }, (_, i) => {
        const n = String(i + 1).padStart(2, '0');
        const createdAt = new Date(Date.UTC(2026, 0, 2 + i, 12));
        return { name: `Sample User ${n}`, username: `sample-${n}`, email: `sample-${n}@example.com`, password, role: 'user', createdAt };
    }));

    const server = app.listen(config.port, config.host, (error) => {
        if (error) {
            throw error;
        }
        logger.warn({ port: config.port }, 'E2E server listening (in-memory database)');
    });

    // Playwright stops this process when the tests finish: close everything so the temp database is deleted
    let stopping = false;
    const stop = async () => {
        if (stopping) {
            return;
        }
        stopping = true;
        server.close();
        await mongoose.disconnect();
        await mongo.stop({ doCleanup: true, force: true });
        fs.rmSync(OUTBOX_PATH, { recursive: true, force: true });
        fs.rmSync(UPLOADS_PATH, { recursive: true, force: true });
        process.exit(0);
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
};

start();
