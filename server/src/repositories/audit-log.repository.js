const mongoose = require('mongoose');
const AuditLog = require('../models/audit-log.model');
const { paginate, searchFilter } = require('../utils/pagination.util');

const create = (entry) => AuditLog.create(entry);

// One page of the log, newest first, for a project's audit page or endpoint (the pagination contract).
// action: one action ('users.delete'), or a group ('users' matches 'users.*'); actor: an account's id;
// target: a record's id (its history); search: the names of the account and the record, and the identifier tried.
const list = ({ search, action, actor, target, page, limit, sort = '-at' }) => paginate(AuditLog, {
    filter: {
        ...searchFilter(search, ['actor.name', 'target.label', 'details.identifier']),
        ...(action && { action: action.includes('.') ? action : mongoose.trusted({ $regex: `^${action.replace(/[^a-zA-Z]/g, '')}[.]` }) }),
        ...(actor && { 'actor.id': actor }),
        ...(target && { 'target.id': target }),
    },
    projection: { at: 1, action: 1, actor: 1, target: 1, details: 1, ip: 1 },
    page,
    limit,
    sort,
});

module.exports = { create, list };
