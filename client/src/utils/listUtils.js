// A list's query parameters without the empty ones: ?search= with nothing in it would still be validated by the
// server, and a clean address is easier to read in the logs. Used by list services: api.get(url, { params: withoutEmpty(params) })
export const withoutEmpty = (params = {}) => Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined),
);
