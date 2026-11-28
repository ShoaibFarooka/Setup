// The audit log against the real app: logins (with failed ones) and changes to accounts
const request = require('supertest');
const app = require('../../src/app');
const db = require('../helpers/db');
const AuditLog = require('../../src/models/audit-log.model');
const auditLogRepository = require('../../src/repositories/audit-log.repository');
const logger = require('../../src/utils/logger.util');
const { createUser } = require('../helpers/user.factory');
const { loginAs } = require('../helpers/auth.helper');

beforeAll(db.connect);
afterEach(async () => {
    jest.restoreAllMocks();
    await db.clear();
});
afterAll(db.close);

// Entries are written after the answer goes out: wait until they are there
const entries = async (count) => {
    for (let i = 0; i < 50 && await AuditLog.countDocuments() < count; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return AuditLog.find().sort({ at: 1, _id: 1 }).lean();
};

describe('audit log', () => {
    test('a login names the account; a failed one only the identifier tried, never the password', async () => {
        const { user, password } = await createUser({ name: 'Ada Lovelace' });

        await loginAs(user.email, password);
        await loginAs(user.email, 'Wrong-pass-1');

        const [ok, failed] = await entries(2);
        expect(ok).toMatchObject({ action: 'auth.login', actor: { name: 'Ada Lovelace', role: 'user' } });
        expect(failed).toMatchObject({ action: 'auth.loginFailed', actor: null, details: { identifier: user.email, reason: 'wrongDetails' } });
        expect(JSON.stringify(failed)).not.toContain('Wrong-pass-1');
    });

    test('changes to accounts: who did it, and the account named as it was then (also once deleted)', async () => {
        const { user: admin, password } = await createUser({ name: 'Main Admin' }, 'admin');
        const { user: target } = await createUser({ name: 'Grace Hopper' });
        const { token } = await loginAs(admin.email, password);
        // The login's own entry is written after its answer: wait for it, then start from an empty log
        await entries(1);
        await AuditLog.deleteMany({});

        await request(app).patch(`/api/users/${target._id}/status`).set('Authorization', `Bearer ${token}`).send({ active: false });
        await request(app).delete(`/api/users/${target._id}`).set('Authorization', `Bearer ${token}`);

        const [status, removed] = await entries(2);
        expect(status).toMatchObject({ action: 'users.status', actor: { name: 'Main Admin' }, target: { kind: 'user', label: 'Grace Hopper' }, details: { active: false } });
        expect(removed).toMatchObject({ action: 'users.delete', target: { kind: 'user', label: 'Grace Hopper' } });
        expect(String(removed.target.id)).toBe(String(target._id));
    });

    test('a refused change is not recorded', async () => {
        const { user: admin, password } = await createUser({}, 'admin');
        const { token } = await loginAs(admin.email, password);
        // The login's own entry is written after its answer: wait for it, then start from an empty log
        await entries(1);
        await AuditLog.deleteMany({});

        const res = await request(app).delete(`/api/users/${admin._id}`).set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(400);
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect(await AuditLog.countDocuments()).toBe(0);
    });

    // The log must never break what it records
    test('a log that cannot be written leaves the answer as it was, and says so in the server log', async () => {
        const { user, password } = await createUser();
        jest.spyOn(auditLogRepository, 'create').mockRejectedValue(new Error('disk full'));

        const { res } = await loginAs(user.email, password);

        expect(res.status).toBe(200);
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect(logger.error).toHaveBeenCalledWith(expect.objectContaining({ action: 'auth.login' }), 'Audit entry not saved');
    });

    test('the repository lists the log newest first, by group of actions', async () => {
        const { user, password } = await createUser();
        await loginAs(user.email, password);
        await loginAs(user.email, 'Wrong-pass-1');
        await entries(2);

        const { items, pagination } = await auditLogRepository.list({ action: 'auth', page: 1, limit: 10 });

        expect(items.map((item) => item.action)).toEqual(['auth.loginFailed', 'auth.login']);
        expect(pagination.totalItems).toBe(2);
        expect((await auditLogRepository.list({ action: 'auth.login', page: 1, limit: 10 })).items).toHaveLength(1);
    });
});
