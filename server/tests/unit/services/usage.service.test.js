const { usageOf } = require('../../../src/services/usage.service');

describe('usage.service usageOf', () => {
    test('the total and each kind of reference that has any; kinds with none are left out', async () => {
        const counters = { company: { drivers: async () => 3, vehicles: async () => 0, orders: async (id) => (id === 'c1' ? 2 : 0) } };

        expect(await usageOf('company', 'c1', counters)).toEqual({ total: 5, by: { drivers: 3, orders: 2 } });
    });

    test('a kind with no counters (or none at all) is not in use', async () => {
        expect(await usageOf('user', 'u1')).toEqual({ total: 0, by: {} });
        expect(await usageOf('unknown', 'x', {})).toEqual({ total: 0, by: {} });
    });
});
