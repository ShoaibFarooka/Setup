// What still refers to a record, counted before it may be deleted: a record in use is never deleted (a delete would
// leave references pointing nowhere, or fail later); the screen offers to deactivate it instead (409 with the counts,
// see deleteAccount in user.service.js and README "Records admins manage").
//
// COUNTERS[kind] maps a name to a function (id) => Promise<number>. A feature that adds a reference to a record adds
// its counter here, in the same change, so a new reference cannot be forgotten:
//   user: { orders: (id) => orderRepository.countByUser(id) },
// Sessions and password reset links are not here: they belong to the account and go with it.
const COUNTERS = {
    user: {},
};

// usageOf('user', id) -> { total, by: { orders: 3, ... } } (only the names with a count above 0)
const usageOf = async (kind, id, counters = COUNTERS) => {
    const entries = await Promise.all(Object.entries(counters[kind] ?? {})
        .map(async ([name, count]) => [name, await count(id)]));
    const by = Object.fromEntries(entries.filter(([, count]) => count > 0));

    return { total: Object.values(by).reduce((sum, count) => sum + count, 0), by };
};

module.exports = {
    COUNTERS,
    usageOf,
};
