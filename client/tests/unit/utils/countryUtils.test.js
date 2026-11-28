import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { COUNTRY_CODES } from '@/constants/countries';
import { countryName, countryOptions } from '@/utils/countryUtils';

describe('countries', () => {
    test('the same codes as the server, which only accepts those', () => {
        // Tests run from client/
        const server = readFileSync(resolve(process.cwd(), '../server/src/utils/countries.util.js'), 'utf8');
        const serverCodes = server.slice(server.indexOf('['), server.indexOf('];')).match(/'[A-Z]{2}'/g).map((code) => code.slice(1, 3));

        expect(COUNTRY_CODES).toEqual(serverCodes);
    });

    test('names in the language; nothing for no code', () => {
        expect(countryName('PK')).toBe('Pakistan');
        expect(countryName('PK', 'ar')).toBe('باكستان');
        expect(countryName('')).toBe('');
    });

    test('options for a dropdown, sorted by name in the language', () => {
        const english = countryOptions('en');
        expect(english).toHaveLength(COUNTRY_CODES.length);
        expect(english.slice(0, 2)).toEqual([{ value: 'AF', label: 'Afghanistan' }, { value: 'AX', label: 'Åland Islands' }]);
        expect(countryOptions('ar').find((option) => option.value === 'SA').label).toBe('المملكة العربية السعودية');
    });
});
