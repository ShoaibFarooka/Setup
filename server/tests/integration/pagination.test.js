// paginate() against a real database, independent of any feature (sessions are a small collection with a reference)
const db = require('../helpers/db');
const Session = require('../../src/models/session.model');
const { paginate } = require('../../src/utils/pagination.util');
const { createUser } = require('../helpers/user.factory');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const addSessions = async (count) => {
    const { user } = await createUser({ name: 'Owner Of Sessions' });
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await Session.insertMany(Array.from({ length: count }, (_, i) => ({ user: user._id, tokenHash: `hash-${String(i).padStart(2, '0')}`, expiresAt })));
    return user;
};

describe('paginate', () => {
    test('one page of plain objects, the totals, and a stable order', async () => {
        await addSessions(5);

        const first = await paginate(Session, { projection: { tokenHash: 1 }, page: 1, limit: 2, sort: 'tokenHash' });
        const last = await paginate(Session, { projection: { tokenHash: 1 }, page: 3, limit: 2, sort: 'tokenHash' });

        expect(first.items.map((item) => item.tokenHash)).toEqual(['hash-00', 'hash-01']);
        expect(first.items[0]).not.toBeInstanceOf(Session);
        expect(first.pagination).toEqual({ page: 1, limit: 2, totalItems: 5, totalPages: 3 });
        expect(last.items.map((item) => item.tokenHash)).toEqual(['hash-04']);
    });

    test('a page after the last one, or a filter matching nothing, is an empty list, not an error', async () => {
        await addSessions(2);

        expect(await paginate(Session, { page: 5, limit: 2 })).toEqual({ items: [], pagination: { page: 5, limit: 2, totalItems: 2, totalPages: 1 } });
        expect((await paginate(Session, { filter: { tokenHash: 'none' } })).pagination.totalItems).toBe(0);
    });

    test('populate fills in referenced documents with only the fields asked for', async () => {
        await addSessions(1);

        const { items } = await paginate(Session, { projection: { user: 1 }, populate: { path: 'user', select: 'name' } });

        expect(items[0].user).toEqual({ _id: expect.anything(), name: 'Owner Of Sessions' });
    });
});
