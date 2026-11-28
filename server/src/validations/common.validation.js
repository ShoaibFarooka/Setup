const yup = require('yup');
const mongoose = require('mongoose');
const { COUNTRY_CODES } = require('../utils/countries.util');

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// Query of every list endpoint (the pagination contract in ../CLAUDE.md): ?page=1&limit=20&sort=-createdAt&search=ada
// sort: the values this endpoint allows ('-' prefix = descending); anything else is refused, so nobody can sort
// by an unindexed or private field. Use with validateQuery(paginationQuery({ sort: [...], defaultSort })).
const paginationQuery = ({ sort = [], defaultSort } = {}) => yup.object({
    page: yup.number().typeError('page must be a number').integer('page must be a whole number')
        .min(1, 'page must be at least 1').default(1),
    limit: yup.number().typeError('limit must be a number').integer('limit must be a whole number')
        .min(1, 'limit must be at least 1').max(MAX_LIMIT, `limit must be at most ${MAX_LIMIT}`).default(DEFAULT_LIMIT),
    sort: yup.string().oneOf(sort, `sort must be one of: ${sort.join(', ')}`).default(defaultSort),
    search: yup.string().trim().max(100, 'search must be at most 100 characters'),
});

// A MongoDB id in the URL (/api/products/:id): a malformed id gets a clear 400 instead of reaching the database.
// Use with validateParams(idParams).
const idParams = yup.object({
    id: yup.string().required('id is required')
        .test('object-id', 'id is not a valid id', (value) => mongoose.isValidObjectId(value) && /^[a-f\d]{24}$/i.test(value)),
});

// PATCH /api/<records>/:id/status: activate or deactivate a record. JSON true / false only.
const statusSchema = yup.object({
    active: yup.boolean().strict().typeError('active must be true or false').required('active is required'),
});

// ?status=active|inactive on list endpoints of records that can be deactivated
const statusFilter = yup.string().oneOf(['active', 'inactive'], 'status must be active or inactive');

// A country (ISO 3166-1 alpha-2 code, utils/countries.util.js): stored as the code, upper case
const countryCode = yup.string().trim().uppercase().oneOf(COUNTRY_CODES, 'Choose a country from the list');

// A form's request key: a UUID the client makes once per form (utils/requestKey.js), so a create sent twice (a double
// click, a retry after a timeout) makes one record (utils/create-once.util.js)
const requestKey = yup.string().required('requestKey is required')
    .matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'requestKey must be a UUID');

module.exports = {
    paginationQuery,
    requestKey,
    countryCode,
    idParams,
    statusSchema,
    statusFilter,
    DEFAULT_LIMIT,
    MAX_LIMIT,
};
