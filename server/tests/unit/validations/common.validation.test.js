const yup = require('yup');
const { countryCode, idParams, paginationQuery, requestKey } = require('../../../src/validations/common.validation');
const { translate } = require('../../../src/utils/i18n.util');

// The schemas give keys; this is the English text people get (the key with Yup's params filled in)
const refusal = async (schema, value) => {
    try {
        await schema.validate(value);
        return null;
    } catch (error) {
        return translate('en', error.message, error.params);
    }
};

describe('paginationQuery', () => {
    const schema = paginationQuery({ sort: ['name', '-name'], defaultSort: '-name' });

    test('defaults: page 1, 20 per page, the endpoint\'s default sort', async () => {
        expect(await schema.validate({})).toEqual({ page: 1, limit: 20, sort: '-name' });
    });

    test('query strings are converted to numbers and the search is trimmed', async () => {
        expect(await schema.validate({ page: '3', limit: '50', search: '  ada ' })).toEqual({ page: 3, limit: 50, sort: '-name', search: 'ada' });
    });

    test.each([
        [{ page: '0' }, 'page must be at least 1'],
        [{ page: '1.5' }, 'page must be a whole number'],
        [{ page: 'abc' }, 'page must be a number'],
        [{ limit: '101' }, 'limit must be at most 100'],
        [{ limit: '0' }, 'limit must be at least 1'],
        [{ sort: 'password' }, 'sort must be one of: name, -name'],
    ])('%o is refused: %s', async (query, message) => {
        expect(await refusal(schema, query)).toBe(message);
    });
});

// A list with filters of its own adds them to the shared query: paginationQuery(...).shape({ ... })
describe('paginationQuery with extra filters', () => {
    const schema = paginationQuery({ sort: ['name'], defaultSort: 'name' })
        .shape({ role: yup.string().oneOf(['admin', 'user'], 'validation.roleInvalid') });

    test('a filter is read with the paging values; leaving it out means "all"', async () => {
        expect(await schema.validate({ role: 'admin', page: '2' })).toEqual({ page: 2, limit: 20, sort: 'name', role: 'admin' });
        expect(await schema.validate({})).toEqual({ page: 1, limit: 20, sort: 'name' });
    });

    test('a value the filter does not know is refused', async () => {
        await expect(schema.validate({ role: 'owner' })).rejects.toThrow('validation.roleInvalid');
    });
});

describe('countryCode', () => {
    test('a listed code, in any case, is stored upper case', async () => {
        expect(await countryCode.validate(' pk ')).toBe('PK');
    });

    test('anything else is refused', async () => {
        expect(await refusal(countryCode, 'QQ')).toBe('Choose a country from the list');
        expect(await refusal(countryCode, 'Pakistan')).toBe('Choose a country from the list');
    });
});

describe('requestKey', () => {
    test('a UUID is accepted; anything else, or nothing, is refused', async () => {
        await expect(requestKey.validate('3f1c2a9e-7b4d-4c1e-9a2b-8d6e5f4a3b2c')).resolves.toBeTruthy();
        expect(await refusal(requestKey, 'not-a-key')).toBe('requestKey must be a UUID');
        expect(await refusal(requestKey, undefined)).toBe('requestKey is required');
    });
});

describe('idParams', () => {
    test('a MongoDB id is accepted', async () => {
        await expect(idParams.validate({ id: '6b041fac255aad3f681a41a1' })).resolves.toBeTruthy();
    });

    test.each(['123', 'not-an-id', 'aaaaaaaaaaaa'])('%s is refused', async (id) => {
        expect(await refusal(idParams, { id })).toBe('id is not a valid id');
    });
});
