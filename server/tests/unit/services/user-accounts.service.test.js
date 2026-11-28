// The account rules of user.service (who may manage whom), with the repositories mocked. MANAGES is the one place a
// project changes them; here a stand-in "editor" role that manages users only shows the refusals.
jest.mock('../../../src/repositories/user.repository');
jest.mock('../../../src/repositories/session.repository');
jest.mock('../../../src/repositories/password-reset.repository');
jest.mock('../../../src/services/usage.service');

const userRepository = require('../../../src/repositories/user.repository');
const sessionRepository = require('../../../src/repositories/session.repository');
const usageService = require('../../../src/services/usage.service');
const userService = require('../../../src/services/user.service');

const editor = { id: 'editor-1', role: 'editor' };
const target = (role) => ({ _id: 'u1', role });

describe('user.service accounts', () => {
    beforeEach(() => {
        userService.MANAGES.editor = ['user'];
        usageService.usageOf.mockResolvedValue({ total: 0, by: {} });
    });
    afterEach(() => {
        delete userService.MANAGES.editor;
        jest.resetAllMocks();
    });

    test('canManage follows MANAGES; an unknown role manages nobody', () => {
        expect(userService.canManage('admin', 'admin')).toBe(true);
        expect(userService.canManage('admin', 'user')).toBe(true);
        expect(userService.canManage('editor', 'admin')).toBe(false);
        expect(userService.canManage('user', 'user')).toBe(false);
    });

    test('a role the actor may not give is refused when creating', async () => {
        await expect(userService.createAccount(editor, { role: 'admin', name: 'X' })).rejects.toMatchObject({ statusCode: 403 });
        expect(userRepository.createUser).not.toHaveBeenCalled();
    });

    test('an account the actor does not manage cannot be changed, given a role, deactivated or deleted', async () => {
        userRepository.findUserById.mockResolvedValue(target('admin'));

        await expect(userService.updateAccount(editor, 'u1', { name: 'X' })).rejects.toMatchObject({ statusCode: 403 });
        await expect(userService.setAccountStatus(editor, 'u1', false)).rejects.toMatchObject({ statusCode: 403 });
        await expect(userService.deleteAccount(editor, 'u1')).rejects.toMatchObject({ statusCode: 403 });

        userRepository.findUserById.mockResolvedValue(target('user'));
        await expect(userService.updateAccount(editor, 'u1', { role: 'admin' })).rejects.toMatchObject({ statusCode: 403 });
        expect(userRepository.updateUserById).not.toHaveBeenCalled();
        expect(userRepository.deleteUserById).not.toHaveBeenCalled();
    });

    test('a taken username -> 409', async () => {
        userRepository.findUserById.mockResolvedValue(target('user'));
        userRepository.userExists.mockResolvedValue(true);

        await expect(userService.updateAccount(editor, 'u1', { username: 'taken' })).rejects.toMatchObject({ statusCode: 409 });
    });

    test('an unknown account -> 404 for every action', async () => {
        userRepository.findUserById.mockResolvedValue(null);

        await expect(userService.updateAccount(editor, 'u1', {})).rejects.toMatchObject({ statusCode: 404 });
        await expect(userService.setAccountStatus(editor, 'u1', true)).rejects.toMatchObject({ statusCode: 404 });
        await expect(userService.deleteAccount(editor, 'u1')).rejects.toMatchObject({ statusCode: 404 });
    });

    test('activating keeps the sessions; deactivating ends them', async () => {
        userRepository.findUserById.mockResolvedValue(target('user'));
        userRepository.updateUserById.mockResolvedValue({ _id: 'u1', role: 'user', active: true });

        await userService.setAccountStatus(editor, 'u1', true);
        expect(sessionRepository.deleteSessionsByUserId).not.toHaveBeenCalled();

        await userService.setAccountStatus(editor, 'u1', false);
        expect(sessionRepository.deleteSessionsByUserId).toHaveBeenCalledWith('u1');
    });
});
