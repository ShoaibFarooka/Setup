const userRepository = require('../repositories/user.repository');
const auditLogRepository = require('../repositories/audit-log.repository');
const logger = require('../utils/logger.util');

// The audit log (audit-log.model.js): who did what and when. Entries are written by the audit middleware
// (audit.middleware.js) after a request has been answered. Writing never fails the request it records: an error is
// logged and the answer goes out as it would have.

// How a record is named in the log, read before the request (a deleted record is gone afterwards). A project adds
// one per kind of record it audits: order: async (id) => (await orderRepository.findById(id))?.number
const LABELS = {
    user: async (id) => (await userRepository.findUserById(id, { name: 1 }))?.name,
};

const labelOf = async (kind, id) => {
    try {
        return (await LABELS[kind]?.(id)) ?? null;
    } catch {
        // An id that is not one (a malformed request already refused) has no name
        return null;
    }
};

// The account behind a request, named as it is now; null for visitors
const actorOf = async (userId) => {
    if (!userId) {
        return null;
    }
    const user = await userRepository.findUserById(userId, { name: 1, role: 1 });
    return user ? { id: user._id, name: user.name, role: user.role } : null;
};

// The account a login names (email or username), or null
const userIdByLogin = async (identifier) => (typeof identifier === 'string' ? await userRepository.findUserIdByLogin(identifier) : null);

// One entry: { action, userId, target: { kind, id, label }, details, ip, requestId }
const record = async ({ action, userId, target = null, details = null, ip, requestId }) => {
    try {
        await auditLogRepository.create({ action, actor: await actorOf(userId), target, details, ip, requestId });
    } catch (err) {
        logger.error({ err, action }, 'Audit entry not saved');
    }
};

module.exports = {
    LABELS,
    labelOf,
    userIdByLogin,
    record,
};
