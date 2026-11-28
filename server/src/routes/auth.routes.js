const router = require('express').Router();

const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const { loginLimiter, forgotPasswordLimiter, resetPasswordLimiter } = require('../middlewares/rate-limit.middleware');
const validationMiddleware = require('../middlewares/validation.middleware');
const authValidations = require('../validations/auth.validation');
const { audit } = require('../middlewares/audit.middleware');
const auditService = require('../services/audit.service');

// Logins go into the audit log, failed ones with the identifier tried (never the password): 401 wrong details,
// 403 a deactivated account. A failed login names no account as the one acting: whoever typed it need not own it.
const loginAudit = audit('auth.login', {
    userId: (req, status) => (status < 400 ? auditService.userIdByLogin(req.body.identifier) : null),
    failures: { 401: 'auth.loginFailed', 403: 'auth.loginFailed' },
    details: (req, body, status) => (status >= 400 ? { identifier: req.body.identifier, reason: status === 403 ? 'deactivated' : 'wrongDetails' } : null),
});

router.post(
    '/login',
    loginLimiter,
    validationMiddleware.validateRequest(authValidations.loginSchema),
    loginAudit,
    authController.login,
);

router.post(
    '/refresh-token',
    authController.refreshToken,
);

router.post(
    '/logout',
    authController.logout,
);

router.post(
    '/logout-all',
    authMiddleware.authenticateRequest,
    authController.logoutAll,
);

router.post(
    '/forgot-password',
    forgotPasswordLimiter,
    validationMiddleware.validateRequest(authValidations.forgotPasswordSchema),
    authController.forgotPassword,
);

router.post(
    '/reset-password',
    resetPasswordLimiter,
    validationMiddleware.validateRequest(authValidations.resetPasswordSchema),
    authController.resetPassword,
);

module.exports = router;
