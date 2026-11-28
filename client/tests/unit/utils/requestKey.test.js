import { newRequestKey } from '@/utils/requestKey';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newRequestKey', () => {
    test('a new UUID each time (what the server\'s requestKey rule accepts)', () => {
        const first = newRequestKey();

        expect(first).toMatch(UUID);
        expect(newRequestKey()).not.toBe(first);
    });

    // crypto.randomUUID exists only on HTTPS and localhost
    test('without crypto.randomUUID (plain HTTP), still a version 4 UUID', () => {
        const original = globalThis.crypto.randomUUID;
        globalThis.crypto.randomUUID = undefined;
        try {
            const keys = new Set(Array.from({ length: 20 }, newRequestKey));
            expect([...keys].every((key) => UUID.test(key))).toBe(true);
            expect(keys.size).toBe(20);
        } finally {
            globalThis.crypto.randomUUID = original;
        }
    });
});
