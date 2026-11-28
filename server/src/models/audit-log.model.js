const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// Who did what and when: logins, changes to records, anything a route records (audit.middleware.js). Written by
// audit.service.js, never changed or deleted by the app (append-only).
// Keep it as long as the project must (a TTL index on `at` if entries may expire).
// actor: the account, as it was named then (null for visitors and failed logins);
// target: the record it was about, named as it was then; details: small facts (a version, the identifier tried).
const auditLogSchema = new mongoose.Schema(
    {
        at: { type: Date, default: Date.now, required: true },
        action: { type: String, required: true },
        actor: {
            type: new mongoose.Schema({ id: ObjectId, name: String, role: String }, { _id: false }),
            default: null,
        },
        target: {
            type: new mongoose.Schema({ kind: String, id: ObjectId, label: String }, { _id: false }),
            default: null,
        },
        details: { type: mongoose.Schema.Types.Mixed, default: null },
        ip: String,
        requestId: String,
    },
    { versionKey: false },
);

// Reading it (repository list): newest first, by action, by account, and a record's history
auditLogSchema.index({ at: -1, _id: -1 });
auditLogSchema.index({ action: 1, at: -1 });
auditLogSchema.index({ 'actor.id': 1, at: -1 });
auditLogSchema.index({ 'target.id': 1, at: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = AuditLog;
