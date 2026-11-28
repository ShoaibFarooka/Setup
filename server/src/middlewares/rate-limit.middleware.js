const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const config = require('../configs/app.config');
const { errorBody } = require('../utils/response.util');

const apiLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    message: errorBody('Too many requests from this IP, please try again later'),
});

// Stricter limit against password guessing; only failed attempts count
const loginLimiter = rateLimit({
    windowMs: config.rateLimit.login.windowMs,
    max: config.rateLimit.login.max,
    skipSuccessfulRequests: true,
    message: errorBody('Too many failed login attempts, please try again later'),
});

// Counted per IP and email address: one person cannot flood someone's inbox with reset emails, and people
// behind a shared IP (an office) can still each ask for their own link
const forgotPasswordLimiter = rateLimit({
    windowMs: config.rateLimit.forgotPassword.windowMs,
    max: config.rateLimit.forgotPassword.max,
    keyGenerator: (req) => {
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        return `${ipKeyGenerator(req.ip)}|${email}`;
    },
    message: errorBody('Too many password reset requests, please try again later'),
});

// Only failed resets count (an unknown or expired link): against guessing tokens
const resetPasswordLimiter = rateLimit({
    windowMs: config.rateLimit.resetPassword.windowMs,
    max: config.rateLimit.resetPassword.max,
    skipSuccessfulRequests: true,
    message: errorBody('Too many failed password reset attempts, please try again later'),
});

// Routes that work without a login (a shared link, a QR code's page): nobody is logged in to hold to account, so a
// stricter limit of their own (config.rateLimit.public), after apiLimiter. One per public area, from config:
//   router.get('/verify/:code', publicLimiter, validateParams(codeParams), controller.verify)
const publicLimiter = rateLimit({
    windowMs: config.rateLimit.public.windowMs,
    max: config.rateLimit.public.max,
    message: errorBody('Too many requests from this IP, please try again later'),
});

module.exports = {
    apiLimiter,
    publicLimiter,
    loginLimiter,
    forgotPasswordLimiter,
    resetPasswordLimiter,
};
