// createOnce (utils/create-once.util.js) and nextNumber (counter.repository.js) against a real database
const mongoose = require('mongoose');
const db = require('../helpers/db');
const { createOnce } = require('../../src/utils/create-once.util');
const counterRepository = require('../../src/repositories/counter.repository');

// A stand-in for a project's record (an order): its request key is unique where given
const Order = mongoose.model('TestOrder', new mongoose.Schema({
    item: String,
    requestKey: { type: String, unique: true, sparse: true },
}));

beforeAll(async () => {
    await db.connect();
    await Order.init();
});
afterEach(db.clear);
afterAll(db.close);

const createOrder = (requestKey, item = 'Book') => createOnce({
    find: () => Order.findOne({ requestKey }).lean(),
    create: async () => (await Order.create({ item, requestKey })).toObject(),
});

describe('createOnce', () => {
    test('the same request key again returns the record made the first time', async () => {
        const first = await createOrder('k-1');
        const again = await createOrder('k-1', 'Something else');

        expect(first.created).toBe(true);
        expect(again).toEqual({ record: expect.objectContaining({ item: 'Book' }), created: false });
        expect(String(again.record._id)).toBe(String(first.record._id));
        expect(await Order.countDocuments()).toBe(1);
    });

    // A double click sends both before either is saved: the database refuses the second, which then finds the first
    test('the same request key sent several times at once makes one record', async () => {
        const results = await Promise.all([1, 2, 3, 4, 5].map(() => createOrder('k-2')));

        expect(results.filter((result) => result.created)).toHaveLength(1);
        expect(new Set(results.map((result) => String(result.record._id))).size).toBe(1);
        expect(await Order.countDocuments({ requestKey: 'k-2' })).toBe(1);
    });

    test('other errors are not hidden', async () => {
        const failing = createOnce({ find: async () => null, create: async () => { throw new Error('database down'); } });

        await expect(failing).rejects.toThrow('database down');
    });
});

describe('counterRepository.nextNumber', () => {
    test('requests at the same moment never get the same number; each sequence counts on its own', async () => {
        const numbers = await Promise.all(Array.from({ length: 20 }, () => counterRepository.nextNumber('invoice-2026')));

        expect([...numbers].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
        expect(await counterRepository.nextNumber('invoice-2027')).toBe(1);
        expect(await counterRepository.nextNumber('invoice-2026')).toBe(21);
    });
});
