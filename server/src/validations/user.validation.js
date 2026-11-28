const yup = require('yup');
const { ROLES } = require('../models/user.model');
const { paginationQuery, statusFilter } = require('./common.validation');
const { passwordRule } = require('./auth.validation');

const nameRule = yup.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name must be at most 60 characters');
const emailRule = yup.string().trim().lowercase().max(254, 'Email is too long').email('Enter a valid email address');
// Same rule as the model (user.model.js)
const usernameRule = yup.string().trim().lowercase()
    .matches(/^[a-z0-9._-]{3,30}$/, 'Username must be 3-30 letters, digits, dots, underscores or hyphens');
const roleRule = yup.string().oneOf(ROLES, `role must be one of: ${ROLES.join(', ')}`);

// PATCH /api/users/me: the fields people may change about themselves. Role, username and password are not here,
// so the validation middleware rejects them as unknown fields (nobody can make themselves an admin this way).
const updateProfileSchema = yup.object().shape({
    name: nameRule,
    email: emailRule,
});

// GET /api/users: the pagination contract, sortable by name or creation date (both indexed), filtered by role and / or
// status
const listUsersQuery = paginationQuery({ sort: ['name', '-name', 'createdAt', '-createdAt'], defaultSort: '-createdAt' }).shape({
    role: roleRule,
    status: statusFilter,
});

// POST /api/users (admins): a new account with its first password (the person can change it with "forgot password")
const createUserSchema = yup.object().shape({
    name: nameRule.required('Name is required'),
    username: usernameRule.required('Username is required'),
    email: emailRule.required('Email is required'),
    password: passwordRule,
    role: roleRule.required('Role is required'),
});

// PATCH /api/users/:id (admins): any of the fields; a new password ends the account's sessions
const updateUserSchema = yup.object().shape({
    name: nameRule,
    username: usernameRule,
    email: emailRule,
    password: passwordRule.optional(),
    role: roleRule,
});

module.exports = {
    updateProfileSchema,
    listUsersQuery,
    createUserSchema,
    updateUserSchema,
};
