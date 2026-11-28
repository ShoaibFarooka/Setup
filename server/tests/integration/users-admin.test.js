// Admins managing accounts: POST /api/users, PATCH /:id, PATCH /:id/status, DELETE /:id, and the list's filters
const request = require('supertest');
const app = require('../../src/app');
const db = require('../helpers/db');
const User = require('../../src/models/user.model');
const Session = require('../../src/models/session.model');
const usageService = require('../../src/services/usage.service');
const { createUser } = require('../helpers/user.factory');
const { loginAs } = require('../helpers/auth.helper');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const newAccount = { name: 'Grace Hopper', username: 'grace', email: 'grace@example.com', password: 'Cobol1959', role: 'user' };

describe('admins managing accounts', () => {
    let admin;
    let token;

    beforeEach(async () => {
        const created = await createUser({ name: 'Main Admin', username: 'main-admin', email: 'main@example.com' }, 'admin');
        admin = created.user;
        ({ token } = await loginAs(admin.email, created.password));
    });

    const asAdmin = (method, url) => request(app)[method](url).set('Authorization', `Bearer ${token}`);

    describe('POST /api/users', () => {
        test('creates an account that can log in; the answer has the admin fields, never the password', async () => {
            const res = await asAdmin('post', '/api/users').send(newAccount);

            expect(res.status).toBe(201);
            expect(res.body.data.user).toEqual({
                id: expect.stringMatching(/^[a-f\d]{24}$/),
                name: 'Grace Hopper',
                username: 'grace',
                email: 'grace@example.com',
                role: 'user',
                active: true,
                createdAt: expect.any(String),
            });
            expect((await loginAs('grace', 'Cobol1959')).res.status).toBe(200);
        });

        test('a taken email -> 409; a weak password, a missing field or an unknown role -> 400', async () => {
            await asAdmin('post', '/api/users').send(newAccount);

            expect((await asAdmin('post', '/api/users').send({ ...newAccount, username: 'other' })).status).toBe(409);
            expect((await asAdmin('post', '/api/users').send({ ...newAccount, username: 'a2', email: 'a2@example.com', password: 'short' })).status).toBe(400);
            expect((await asAdmin('post', '/api/users').send({ ...newAccount, name: undefined })).status).toBe(400);
            expect((await asAdmin('post', '/api/users').send({ ...newAccount, role: 'owner' })).status).toBe(400);
        });

        test('a user (not an admin) cannot create accounts -> 403', async () => {
            const { user, password } = await createUser();
            const { token: userToken } = await loginAs(user.email, password);

            const res = await request(app).post('/api/users').set('Authorization', `Bearer ${userToken}`).send(newAccount);

            expect(res.status).toBe(403);
        });
    });

    describe('PATCH /api/users/:id', () => {
        test('changes details and role', async () => {
            const { user } = await createUser();

            const res = await asAdmin('patch', `/api/users/${user._id}`).send({ name: 'New Name', role: 'admin' });

            expect(res.status).toBe(200);
            expect(res.body.data.user).toMatchObject({ name: 'New Name', role: 'admin' });
        });

        test('a new password ends every session of the account', async () => {
            const { user, password } = await createUser();
            const { cookie } = await loginAs(user.email, password);

            await asAdmin('patch', `/api/users/${user._id}`).send({ password: 'Newpass123' });

            expect((await request(app).post('/api/auth/refresh-token').set('Cookie', cookie)).status).toBe(401);
            expect((await loginAs(user.email, 'Newpass123')).res.status).toBe(200);
        });

        test('an admin keeps their own role (so the app never loses its last admin) but may change their own name', async () => {
            expect((await asAdmin('patch', `/api/users/${admin._id}`).send({ role: 'user' })).status).toBe(400);
            expect((await asAdmin('patch', `/api/users/${admin._id}`).send({ name: 'Renamed Admin' })).status).toBe(200);
        });

        test('an email of another account -> 409; an unknown id -> 404; a malformed id -> 400', async () => {
            const { user } = await createUser();
            const { user: other } = await createUser();

            expect((await asAdmin('patch', `/api/users/${user._id}`).send({ email: other.email })).status).toBe(409);
            expect((await asAdmin('patch', '/api/users/6b041fac255aad3f681a41a1').send({ name: 'Nobody' })).status).toBe(404);
            expect((await asAdmin('patch', '/api/users/not-an-id').send({ name: 'Nobody' })).status).toBe(400);
        });
    });

    describe('PATCH /api/users/:id/status', () => {
        test('a deactivated account: refused at login (403, after the right password), its sessions ended, role-checked routes refuse its token (401)', async () => {
            const { user, password } = await createUser({}, 'admin');
            const { token: oldToken, cookie } = await loginAs(user.email, password);

            const res = await asAdmin('patch', `/api/users/${user._id}/status`).send({ active: false });

            expect(res.status).toBe(200);
            expect(res.body.data.user.active).toBe(false);
            expect(await Session.countDocuments({ user: user._id })).toBe(0);
            const login = await loginAs(user.email, password);
            expect(login.res.status).toBe(403);
            expect(login.res.body.message).toBe('This account has been deactivated');
            // A wrong password says nothing about the account
            expect((await loginAs(user.email, 'Wrong1234')).res.status).toBe(401);
            expect((await request(app).post('/api/auth/refresh-token').set('Cookie', cookie)).status).toBe(401);
            expect((await request(app).get('/api/users').set('Authorization', `Bearer ${oldToken}`)).status).toBe(401);
        });

        test('activated again, it can log in', async () => {
            const { user, password } = await createUser();
            await asAdmin('patch', `/api/users/${user._id}/status`).send({ active: false });

            await asAdmin('patch', `/api/users/${user._id}/status`).send({ active: true });

            expect((await loginAs(user.email, password)).res.status).toBe(200);
        });

        test('only JSON true or false; nobody changes their own status', async () => {
            const { user } = await createUser();

            expect((await asAdmin('patch', `/api/users/${user._id}/status`).send({ active: 'false' })).status).toBe(400);
            expect((await asAdmin('patch', `/api/users/${admin._id}/status`).send({ active: false })).status).toBe(400);
        });
    });

    describe('DELETE /api/users/:id', () => {
        test('deletes the account and its sessions', async () => {
            const { user, password } = await createUser();
            await loginAs(user.email, password);

            const res = await asAdmin('delete', `/api/users/${user._id}`);

            expect(res.status).toBe(200);
            expect(await User.exists({ _id: user._id })).toBeNull();
            expect(await Session.countDocuments({ user: user._id })).toBe(0);
        });

        test('nobody deletes themselves', async () => {
            expect((await asAdmin('delete', `/api/users/${admin._id}`)).status).toBe(400);
        });

        // What a project adds to usage.service COUNTERS: here a stand-in reference that counts 2
        test('an account in use -> 409 with what uses it, and it stays', async () => {
            const { user } = await createUser();
            usageService.COUNTERS.user.orders = async () => 2;
            try {
                const res = await asAdmin('delete', `/api/users/${user._id}`);

                expect(res.status).toBe(409);
                expect(res.body).toMatchObject({ success: false, data: { usage: { orders: 2 } } });
                expect(await User.exists({ _id: user._id })).not.toBeNull();
            } finally {
                delete usageService.COUNTERS.user.orders;
            }
        });
    });

    describe('GET /api/users filters', () => {
        test('by role and by status; an account saved before `active` existed counts as active', async () => {
            const { user: inactive } = await createUser({ name: 'Gone User' });
            await asAdmin('patch', `/api/users/${inactive._id}/status`).send({ active: false });
            const { user: old } = await createUser({ name: 'Old User' });
            await User.collection.updateOne({ _id: old._id }, { $unset: { active: '' } });

            const names = async (query) => (await asAdmin('get', `/api/users${query}`)).body.data.items.map((user) => user.name).sort();

            expect(await names('?role=admin')).toEqual(['Main Admin']);
            expect(await names('?status=inactive')).toEqual(['Gone User']);
            expect(await names('?status=active')).toEqual(['Main Admin', 'Old User']);
            expect((await asAdmin('get', '/api/users?status=maybe')).status).toBe(400);
        });
    });
});
