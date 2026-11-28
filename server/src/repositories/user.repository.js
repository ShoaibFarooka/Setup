const mongoose = require('mongoose');
const User = require('../models/user.model');
const { paginate, searchFilter } = require('../utils/pagination.util');

const createUser = (data) => User.create(data);

// Lean by default (a plain object, faster): every caller only reads the user
const findUserById = (userId, projection = null, options = { lean: true }) =>
    User.findById(userId, projection, options);

// One page of users; search matches name, username or email (case-insensitive "contains"); role and status filter.
// Inactive means active: false (accounts saved before the field existed count as active).
const listUsers = ({ search, role, status, page, limit, sort }) => paginate(User, {
    filter: {
        ...searchFilter(search, ['name', 'username', 'email']),
        ...(role && { role }),
        ...(status && { active: status === 'active' ? mongoose.trusted({ $ne: false }) : false }),
    },
    projection: { name: 1, username: 1, email: 1, role: 1, active: 1, createdAt: 1 },
    page,
    limit,
    sort,
});

const userExists = (filter) => User.exists(filter);

// Emails are stored in lowercase
const findUserByEmail = (email, projection = null) =>
    User.findOne({ email: email.trim().toLowerCase() }, projection, { lean: true });

// `password` is `select: false` on the model, so it has to be asked for explicitly.
// Email and username are stored in lowercase, so the login is case-insensitive
// The id of the account a login names (email or username), or null
const findUserIdByLogin = async (identifier) => {
    const value = identifier.trim().toLowerCase();
    return (await User.findOne({ $or: [{ email: value }, { username: value }] }, { _id: 1 }, { lean: true }))?._id ?? null;
};

const findUserByLoginWithPassword = (identifier) => {
    const value = identifier.trim().toLowerCase();
    return User.findOne({ $or: [{ email: value }, { username: value }] }).select('+password');
};

// projection limits the returned fields; it is applied with select(), because findByIdAndUpdate ignores a
// projection passed in its options
const updateUserById = (userId, update, options = { returnDocument: 'after', runValidators: true }, projection = null) => {
    const query = User.findByIdAndUpdate(userId, update, options);
    return projection ? query.select(projection) : query;
};

const deleteUserById = (userId) => User.findByIdAndDelete(userId);

module.exports = {
    createUser,
    deleteUserById,
    findUserById,
    listUsers,
    userExists,
    findUserByEmail,
    findUserByLoginWithPassword,
    findUserIdByLogin,
    updateUserById,
};
