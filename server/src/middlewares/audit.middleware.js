const auditService = require('../services/audit.service');
const logger = require('../utils/logger.util');

// Records a request in the audit log once it has been answered (audit.service.js), so routes stay as they are:
//   router.delete('/:id', ...managers, validateParams(idParams), audit('users.delete', { kind: 'user' }), controller.remove)
// It records only a success (status below 400), unless `failures` names an action for a failed status.
//   kind: the record it is about ('user', 'order', ...); its id is req.params.id, or idOf(req, body) for a new one
//         (body: the JSON answer); its name is read before the request runs (a deleted record is gone afterwards),
//         or taken from the answer (labelOf(body)) for a new one
//   details(req, body, status): small facts worth keeping (a version, the identifier tried); never secrets
//   userId(req, status): the account when the request carries no token (a login); by default the token's
//   when(status): records only for these answers (an order made again by the same request key is a 200, not new)
//   failures: { 401: 'auth.loginFailed' }: an action to record for a failed status instead of nothing
const audit = (action, {
    kind, idOf, labelOf, details, userId, when, failures,
} = {}) => async (req, res, next) => {
    let body;
    const json = res.json.bind(res);
    res.json = (payload) => {
        body = payload;
        return json(payload);
    };

    const knownId = req.params?.id;
    const knownLabel = kind && knownId ? await auditService.labelOf(kind, knownId) : null;

    res.on('finish', async () => {
        const status = res.statusCode;
        const name = status < 400 ? action : failures?.[status];
        if (!name || (status < 400 && when && !when(status))) {
            return;
        }
        // After the answer nothing would catch a failure, and an unhandled one stops the server (index.js): every
        // failure (a lookup with the database away) ends in the log, like a failed write in record()
        try {
            const id = knownId ?? idOf?.(req, body);
            await auditService.record({
                action: name,
                userId: userId ? await userId(req, status) : req.user?.id,
                // A route that finds its record otherwise (a public page: by a code) names it itself
                target: res.locals.auditTarget ?? (kind && id ? { kind, id, label: labelOf?.(body) ?? knownLabel } : null),
                details: details?.(req, body, status) ?? null,
                ip: req.ip,
                requestId: req.id,
            });
        } catch (err) {
            (req.log ?? logger).error({ err, action: name }, 'Audit entry not saved');
        }
    });
    next();
};

// The four entries of a record admins manage: recordAudit('users', 'user', 'user', 'name') -> { create, update,
// status, remove } middlewares. key: the record's key in the answer (data.user); labelField: its name there.
const recordAudit = (group, kind, key, labelField) => {
    const fromAnswer = { idOf: (req, body) => body?.data?.[key]?.id, labelOf: (body) => body?.data?.[key]?.[labelField] };
    return {
        create: audit(group + '.create', { kind, ...fromAnswer }),
        update: audit(group + '.update', { kind, labelOf: fromAnswer.labelOf }),
        status: audit(group + '.status', { kind, labelOf: fromAnswer.labelOf, details: (req) => ({ active: req.body.active }) }),
        remove: audit(group + '.delete', { kind }),
    };
};

module.exports = { audit, recordAudit };
