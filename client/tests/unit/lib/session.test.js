import { session } from '@/lib/session';

describe('session', () => {
    test('starts as checking (restoring after a page load)', () => {
        expect(session.getState()).toEqual({ status: 'checking', accessToken: null, endedByUser: false, error: null });
    });

    test('start keeps the access token in memory', () => {
        session.start('token-1');

        expect(session.getState()).toEqual({ status: 'authenticated', accessToken: 'token-1', endedByUser: false, error: null });
    });

    test('end forgets the token and remembers whether the user logged out themselves', () => {
        session.start('token-1');

        session.end({ byUser: true });

        expect(session.getState()).toEqual({ status: 'anonymous', accessToken: null, endedByUser: true, error: null });
    });

    test('unreachable: the login could not be checked; check: restoring again', () => {
        const error = { status: 0 };
        session.unreachable(error);
        expect(session.getState()).toEqual({ status: 'unreachable', accessToken: null, endedByUser: false, error });

        session.check();
        expect(session.getState()).toEqual({ status: 'checking', accessToken: null, endedByUser: false, error: null });
    });

    test('subscribers are told about every change until they unsubscribe', () => {
        const listener = vi.fn();
        const unsubscribe = session.subscribe(listener);

        session.start('token-1');
        unsubscribe();
        session.end();

        expect(listener).toHaveBeenCalledTimes(1);
    });
});
