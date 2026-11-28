const mongoose = require('mongoose');

// admin: manages accounts (and, in a project, everything else); user: the app itself. The client lists the same
// roles in ROLES (client/src/constants/appConstants.js).
const ROLES = ['admin', 'user'];

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[a-z0-9._-]{3,30}$/, 'Username must be 3-30 letters, digits, dots, underscores or hyphens'],
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
            select: false,
        },
        role: {
            type: String,
            default: 'user',
            enum: ROLES,
        },
        // A deactivated account cannot log in or refresh its session, and role-checked routes refuse it. Accounts
        // saved before this field existed have no value and count as active (only `false` is inactive).
        active: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true },
);

// Indexes for the fields the user list sorts and filters by (GET /api/users); _id is part of each because
// paginate() adds it as a tie-breaker. Username and email are indexed by `unique`.
userSchema.index({ createdAt: -1, _id: -1 });
userSchema.index({ name: 1, _id: 1 });
userSchema.index({ role: 1, createdAt: -1, _id: -1 });
userSchema.index({ active: 1, createdAt: -1, _id: -1 });

const User = mongoose.model('User', userSchema);

module.exports = User;
module.exports.ROLES = ROLES;
