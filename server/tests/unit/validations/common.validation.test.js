const yup = require('yup');
const { idParams, paginationQuery } = require('../../../src/validations/common.validation');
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

describe('idParams', () => {
    test('a MongoDB id is accepted', async () => {
        await expect(idParams.validate({ id: '6b041fac255aad3f681a41a1' })).resolves.toBeTruthy();
    });

    test.each(['123', 'not-an-id', 'aaaaaaaaaaaa'])('%s is refused', async (id) => {
        expect(await refusal(idParams, { id })).toBe('id is not a valid id');
    });
});
