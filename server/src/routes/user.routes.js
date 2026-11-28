const router = require('express').Router();

const userController = require('../controllers/user.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const { validateParams, validateQuery, validateRequest } = require('../middlewares/validation.middleware');
const { idParams, statusSchema } = require('../validations/common.validation');
const { createUserSchema, listUsersQuery, updateProfileSchema, updateUserSchema } = require('../validations/user.validation');
const { recordAudit } = require('../middlewares/audit.middleware');

// Changes to accounts go into the audit log (who changed which account, named as it was then)
const logged = recordAudit('users', 'user', 'user', 'name');

// Admins only (which accounts an admin may change is decided in the service: MANAGES)
const adminOnly = [authMiddleware.authenticateRequest, authMiddleware.verifyRole(['admin'])];

// The logged-in user (any role). Before the /:id routes, so "me" is never taken for an id.
router.get('/me', authMiddleware.authenticateRequest, userController.fetchUserInfo);
router.patch('/me', authMiddleware.authenticateRequest, validateRequest(updateProfileSchema), userController.updateUserInfo);

// Admins: the Users screens (a paginated, searchable list, and managing accounts)
router.get('/', ...adminOnly, validateQuery(listUsersQuery), userController.listUsers);
router.post('/', ...adminOnly, validateRequest(createUserSchema), logged.create, userController.createUser);
router.patch('/:id', ...adminOnly, validateParams(idParams), validateRequest(updateUserSchema), logged.update, userController.updateUser);
router.patch('/:id/status', ...adminOnly, validateParams(idParams), validateRequest(statusSchema), logged.status, userController.setUserStatus);
router.delete('/:id', ...adminOnly, validateParams(idParams), logged.remove, userController.deleteUser);

module.exports = router;
