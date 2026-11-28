const userService = require('../services/user.service');
const { successBody } = require('../utils/response.util');

const fetchUserInfo = async (req, res) => {
    const user = await userService.fetchUser(req.user.id);
    res.status(200).json(successBody(req.t('users.fetched'), { user }));
};

// Body already validated (updateProfileSchema): only name and email can reach this
const updateUserInfo = async (req, res) => {
    const user = await userService.updateProfile(req.user.id, req.body);
    res.status(200).json(successBody(req.t('users.profileUpdated'), { user }));
};

// Query already validated (listUsersQuery): page, limit, sort and search are clean values
const listUsers = async (req, res) => {
    const result = await userService.listUsers(req.query);
    res.status(200).json(successBody(req.t('users.listFetched'), result));
};

// Admins: the Users screens. Bodies and ids are validated; which accounts the admin may change is the service's rule.
const createUser = async (req, res) => {
    const user = await userService.createAccount(req.user, req.body);
    res.status(201).json(successBody(req.t('users.created'), { user }));
};

const updateUser = async (req, res) => {
    const user = await userService.updateAccount(req.user, req.params.id, req.body);
    res.status(200).json(successBody(req.t('users.updated'), { user }));
};

const setUserStatus = async (req, res) => {
    const user = await userService.setAccountStatus(req.user, req.params.id, req.body.active);
    res.status(200).json(successBody(req.t(user.active ? 'users.activated' : 'users.deactivated'), { user }));
};

const deleteUser = async (req, res) => {
    await userService.deleteAccount(req.user, req.params.id);
    res.status(200).json(successBody(req.t('users.deleted'), null));
};

module.exports = {
    fetchUserInfo,
    updateUserInfo,
    listUsers,
    createUser,
    updateUser,
    setUserStatus,
    deleteUser,
};
