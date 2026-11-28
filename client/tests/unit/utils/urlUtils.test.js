import { serverFileUrl } from '@/utils/urlUtils';

describe('serverFileUrl', () => {
    test('a path the server gave becomes an address on the server', () => {
        expect(serverFileUrl('/uploads/avatars/a.png')).toBe('http://api.test/uploads/avatars/a.png');
    });

    test('no file: null', () => {
        expect(serverFileUrl(null)).toBeNull();
        expect(serverFileUrl('')).toBeNull();
    });
});
