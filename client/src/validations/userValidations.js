import * as yup from 'yup';

// Mirrors the server's updateProfileSchema (server/src/validations/user.validation.js) for instant feedback;
// the server still validates every request
export const profileSchema = yup.object({
    name: yup.string().trim().required('Name is required!').min(2, 'Name must be at least 2 characters!').max(60, 'Name must be at most 60 characters!'),
    email: yup.string().trim().required('Email is required!').max(254, 'Email is too long!').email('Enter a valid email address!'),
});

// An account, by an admin (the server's createUserSchema / updateUserSchema). editing: the password may stay empty
// (kept as it is); a new account needs one.
export const userSchema = (editing = false) => yup.object({
    name: yup.string().trim().required('Name is required!').min(2, 'Name must be at least 2 characters!').max(60, 'Name must be at most 60 characters!'),
    username: yup.string().trim().required('Username is required!')
        .matches(/^[a-zA-Z0-9._-]{3,30}$/, 'Username must be 3-30 letters, digits, dots, underscores or hyphens!'),
    email: yup.string().trim().required('Email is required!').max(254, 'Email is too long!').email('Enter a valid email address!'),
    password: yup.string()
        .test('required', 'Password is required!', (value) => editing || Boolean(value))
        // Only checked when given (empty while editing: unchanged)
        .test('rule', 'Password must be 8-72 characters with a letter and a number!', (value) => !value
            || (value.length >= 8 && value.length <= 72 && /[a-zA-Z]/.test(value) && /\d/.test(value))),
    role: yup.string().required('Role is required!'),
});
