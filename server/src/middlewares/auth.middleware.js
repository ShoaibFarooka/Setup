const { throwError } = require('../utils/app-error.util');
const userRepository = require('../repositories/user.repository');
const authUtils = require('../utils/auth.util');

// Errors are thrown as AppError and answered by the error handler, like everywhere else

const authenticateRequest = (req, res, next) => {
    try {
        const token = req.headers['authorization']?.split(' ')[1];
        const payload = token && authUtils.verifyAccessToken(token);

        if (!payload) {
            throwError('Invalid or missing token!', 401);
        }

        req.user = payload;
        next();
    } catch (error) {
        next(error);
    }
};

const verifyRole = (requiredRoles) => {
    return async (req, res, next) => {
        try {
            const user = await userRepository.findUserById(req.user?.id, { role: 1, active: 1 });

            if (!user) {
                throwError('User not found', 404);
            }

            // Deactivated since the token was issued: 401, so the client tries to refresh, which fails too and ends
            // the session (deactivating also deleted the account's sessions)
            if (user.active === false) {
                throwError('This account has been deactivated', 401);
            }

            if (!requiredRoles.includes(user.role)) {
                throwError('Insufficient role', 403);
            }

            // Current role from the database (the role in the token may be outdated)
            req.user.role = user.role;
            next();
        } catch (error) {
            next(error);
        }
    };
};

module.exports = {
    authenticateRequest,
    verifyRole,
};
