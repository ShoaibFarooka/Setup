const { COUNTRY_CODES, countryName } = require('../../../src/utils/countries.util');

describe('countries.util', () => {
    test('every code is a two-letter code, listed once, in order, with an English and an Arabic name', () => {
        expect(new Set(COUNTRY_CODES).size).toBe(COUNTRY_CODES.length);
        expect([...COUNTRY_CODES].sort()).toEqual(COUNTRY_CODES);
        for (const code of COUNTRY_CODES) {
            expect(code).toMatch(/^[A-Z]{2}$/);
            expect(countryName(code, 'en')).not.toBe(code);
            expect(countryName(code, 'ar')).not.toBe(code);
        }
    });

    test('names in the language asked for; English by default; an unknown code as it is', () => {
        expect(countryName('PK')).toBe('Pakistan');
        expect(countryName('PK', 'ar')).toBe('باكستان');
        expect(countryName('QQ')).toBe('QQ');
    });
});
