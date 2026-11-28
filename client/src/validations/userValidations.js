import * as yup from 'yup';

// Mirrors the server's updateProfileSchema (server/src/validations/user.validation.js) for instant feedback;
// the server still validates every request. Messages are keys in src/locales/*.json.
export const profileSchema = yup.object({
    name: yup.string().trim().required('validation.nameRequired').min(2, 'validation.nameMin').max(60, 'validation.nameMax'),
    email: yup.string().trim().required('validation.emailRequired').max(254, 'validation.emailTooLong').email('validation.emailInvalid'),
});

// An account, by an admin (the server's createUserSchema / updateUserSchema). editing: the password may stay empty
// (kept as it is); a new account needs one. Messages are keys in src/locales/*.json.
export const userSchema = (editing = false) => yup.object({
    name: yup.string().trim().required('validation.nameRequired').min(2, 'validation.nameMin').max(60, 'validation.nameMax'),
    username: yup.string().trim().required('validation.usernameRequired')
        .matches(/^[a-zA-Z0-9._-]{3,30}$/, 'validation.usernameInvalid'),
    email: yup.string().trim().required('validation.emailRequired').max(254, 'validation.emailTooLong').email('validation.emailInvalid'),
    password: yup.string()
        .test('required', 'validation.passwordRequired', (value) => editing || Boolean(value))
        // Only checked when given (empty while editing: unchanged)
        .test('rule', 'validation.passwordRule', (value) => !value
            || (value.length >= 8 && value.length <= 72 && /[a-zA-Z]/.test(value) && /\d/.test(value))),
    role: yup.string().required('validation.roleRequired'),
});
