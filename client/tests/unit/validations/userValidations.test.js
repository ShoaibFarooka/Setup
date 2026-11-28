import { profileSchema, userSchema } from '@/validations/userValidations';
import { validateForm } from '@/utils/validationUtils';
import { t } from '@/lib/i18n';

// The schemas return message keys; the English texts are what people see
const messages = async (schema, values) => Object.fromEntries(
    Object.entries(await validateForm(schema, values)).map(([field, key]) => [field, t(key)]),
);

describe('profileSchema', () => {
    test('a name and an email are valid', async () => {
        expect(await messages(profileSchema, { name: 'Ada', email: 'ada@example.com' })).toEqual({});
    });

    test('both are required', async () => {
        expect(await messages(profileSchema, { name: '  ', email: '' })).toEqual({
            name: 'Name is required!',
            email: 'Email is required!',
        });
    });

    test('the same limits as the server', async () => {
        expect(await messages(profileSchema, { name: 'A', email: 'nope' })).toEqual({
            name: 'Name must be at least 2 characters!',
            email: 'Enter a valid email address!',
        });
        expect(await messages(profileSchema, { name: 'x'.repeat(61), email: `${'a'.repeat(250)}@b.co` })).toEqual({
            name: 'Name must be at most 60 characters!',
            email: 'Email is too long!',
        });
    });
});

describe('userSchema (an account, by an admin)', () => {
    const valid = { name: 'Grace Hopper', username: 'grace', email: 'grace@example.com', password: 'Cobol1959', role: 'user' };
    const errorsOf = (values, editing) => messages(userSchema(editing), values);

    test('a complete new account passes', async () => {
        expect(await errorsOf(valid, false)).toEqual({});
    });

    test('a new account needs a password; while editing it may stay empty (unchanged)', async () => {
        expect(await errorsOf({ ...valid, password: '' }, false)).toEqual({ password: 'Password is required!' });
        expect(await errorsOf({ ...valid, password: '' }, true)).toEqual({});
    });

    test('a given password must follow the server\'s rule, also while editing', async () => {
        expect(await errorsOf({ ...valid, password: 'short' }, true)).toEqual({ password: 'Password must be 8-72 characters with a letter and a number!' });
        expect(await errorsOf({ ...valid, password: 'onlyletters' }, false)).toEqual({ password: 'Password must be 8-72 characters with a letter and a number!' });
    });

    test('a username like the server\'s: 3-30 letters, digits, dots, underscores or hyphens', async () => {
        expect(await errorsOf({ ...valid, username: 'a b' }, false)).toEqual({ username: 'Username must be 3-30 letters, digits, dots, underscores or hyphens!' });
    });
});
