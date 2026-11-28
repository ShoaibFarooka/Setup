const mongoose = require('mongoose');
const userRepository = require('../repositories/user.repository');
const sessionRepository = require('../repositories/session.repository');
const passwordResetRepository = require('../repositories/password-reset.repository');
const usageService = require('./usage.service');
const authUtils = require('../utils/auth.util');

const { throwError } = require('../utils/app-error.util');

const userProjection = {
    name: 1,
    username: 1,
    email: 1,
    role: 1,
    _id: 0,
};

const createUser = async (userData, role = 'user') => {
    const { name, password } = userData;
    const email = userData.email?.trim().toLowerCase();
    const username = userData.username?.trim().toLowerCase();

    if (await userRepository.userExists({ email })) {
        throwError('A user with that email has already been registered!', 409);
    }
    if (await userRepository.userExists({ username })) {
        throwError('A user with that username has already been registered!', 409);
    }

    const passwordDigest = await authUtils.hashPassword(password);

    const user = await userRepository.createUser({
        name,
        username,
        email,
        password: passwordDigest,
        role,
    });

    return user;
};

const fetchUser = async (userId) => {
    const user = await userRepository.findUserById(userId, userProjection);
    if (!user) {
        throwError('User not found!', 404);
    }

    return user;
};

// Changes the logged-in user's own name and/or email; returns the updated user (public fields only)
const updateProfile = async (userId, changes) => {
    const update = {};
    if (changes.name !== undefined) {
        update.name = changes.name;
    }
    if (changes.email !== undefined) {
        update.email = changes.email.trim().toLowerCase();
        // Another account with this email (keeping your own email is fine). The $ne operator is ours, not user
        // input, so it is marked trusted for sanitizeFilter (trusted() wraps the object that holds the operator).
        if (await userRepository.userExists({ email: update.email, _id: mongoose.trusted({ $ne: userId }) })) {
            throwError('A user with that email has already been registered!', 409);
        }
    }

    const user = await userRepository.updateUserById(userId, update, { returnDocument: 'after', runValidators: true }, userProjection);
    if (!user) {
        throwError('User not found!', 404);
    }

    return user;
};

// How the admin Users screens see an account: a string `id` (the client's row key); `active` is missing on accounts
// saved before it existed: active
const toAdminUser = (user) => ({
    id: String(user._id),
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    active: user.active !== false,
    createdAt: user.createdAt,
});

// Another account with this value (an account may keep its own). $ne is ours, not user input: trusted.
const takenByOther = (field, value, userId) => userRepository.userExists({ [field]: value, _id: mongoose.trusted({ $ne: userId }) });

// A page of users for admins ({ items, pagination }); query is validated (listUsersQuery)
const listUsers = async (query) => {
    const { items, pagination } = await userRepository.listUsers(query);
    return { items: items.map(toAdminUser), pagination };
};

// Which accounts each role may manage (create, change, activate / deactivate, delete), and so which roles it may give.
// The one place a project changes this (the client mirrors it in MANAGES, constants/appConstants.js). Nobody changes
// their own role or status, or deletes themselves, so the app always keeps at least one admin.
const MANAGES = { admin: ['admin', 'user'] };
const canManage = (actorRole, targetRole) => (MANAGES[actorRole] ?? []).includes(targetRole);

const findOrFail = async (userId) => {
    const user = await userRepository.findUserById(userId, { role: 1 });
    if (!user) {
        throwError('User not found!', 404);
    }
    return user;
};

// A new account (body validated by createUserSchema); actor: req.user ({ id, role })
const createAccount = async (actor, { role, ...data }) => {
    if (!canManage(actor.role, role)) {
        throwError('You cannot give this role', 403);
    }
    return toAdminUser(await createUser(data, role));
};

// Changes an account the actor manages, or the actor's own details (never their own role). A new password, like a
// password reset, ends every session of the account.
const updateAccount = async (actor, userId, changes) => {
    const current = await findOrFail(userId);
    const isSelf = String(userId) === String(actor.id);
    if (isSelf && changes.role !== undefined && changes.role !== current.role) {
        throwError('You cannot change your own role', 400);
    }
    if (!isSelf && !canManage(actor.role, current.role)) {
        throwError('You cannot change this account', 403);
    }
    if (!isSelf && changes.role !== undefined && !canManage(actor.role, changes.role)) {
        throwError('You cannot give this role', 403);
    }
    if (changes.email !== undefined && await takenByOther('email', changes.email, userId)) {
        throwError('A user with that email has already been registered!', 409);
    }
    if (changes.username !== undefined && await takenByOther('username', changes.username, userId)) {
        throwError('A user with that username has already been registered!', 409);
    }

    const { password, ...update } = changes;
    if (password !== undefined) {
        update.password = await authUtils.hashPassword(password);
    }
    const user = await userRepository.updateUserById(userId, update);
    if (password !== undefined) {
        await sessionRepository.deleteSessionsByUserId(userId);
    }

    return toAdminUser(user);
};

// Activates or deactivates an account the actor manages. Deactivating ends its sessions at once; its access token
// still works for a few minutes on routes that only check the token (role-checked routes refuse it at once).
const setAccountStatus = async (actor, userId, active) => {
    if (String(userId) === String(actor.id)) {
        throwError('You cannot deactivate your own account', 400);
    }
    const current = await findOrFail(userId);
    if (!canManage(actor.role, current.role)) {
        throwError('You cannot change this account', 403);
    }

    const user = await userRepository.updateUserById(userId, { active });
    if (!active) {
        await sessionRepository.deleteSessionsByUserId(userId);
    }

    return toAdminUser(user);
};

// Deletes an account the actor manages that nothing refers to. One in use is refused (409, data.usage says what uses
// it), and the screen offers to deactivate it instead.
const deleteAccount = async (actor, userId) => {
    if (String(userId) === String(actor.id)) {
        throwError('You cannot delete your own account', 400);
    }
    const current = await findOrFail(userId);
    if (!canManage(actor.role, current.role)) {
        throwError('You cannot change this account', 403);
    }

    const usage = await usageService.usageOf('user', userId);
    if (usage.total > 0) {
        throwError(`This account is used by ${usage.total} records, so it cannot be deleted`, 409, { data: { usage: usage.by } });
    }

    await sessionRepository.deleteSessionsByUserId(userId);
    await passwordResetRepository.deletePasswordResetsByUserId(userId);
    await userRepository.deleteUserById(userId);
};

module.exports = {
    createUser,
    fetchUser,
    updateProfile,
    listUsers,
    MANAGES,
    canManage,
    createAccount,
    updateAccount,
    setAccountStatus,
    deleteAccount,
};
