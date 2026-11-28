import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AuthContext } from './authContext';
import { session } from '@/lib/session';
import { restoreSession } from '@/lib/axiosInstance';
import { clearAllDrafts } from '@/lib/drafts';

// Holds the session (who is logged in), not data: data from the server lives in the TanStack Query cache
const AuthProvider = ({ children }) => {
    const queryClient = useQueryClient();
    const state = useSyncExternalStore(session.subscribe, session.getState);

    // After a page load the access token is gone (it is only in memory): get a new one with the refresh
    // token cookie. No cookie or an expired one simply means nobody is logged in.
    useEffect(() => {
        if (session.getState().status === 'checking') {
            restoreSession();
        }
    }, []);

    // Cached server data belongs to the user who was logged in; clear it so the next user never sees it. Only when a
    // session ends: a public page (open without a login) may start loading its data before the first session check
    // ends, and clearing then would drop that request and leave the page loading forever.
    const wasLoggedIn = useRef(false);
    useEffect(() => {
        if (state.status === 'authenticated') {
            wasLoggedIn.current = true;
        }
        if (state.status === 'anonymous' && wasLoggedIn.current) {
            queryClient.clear();
            wasLoggedIn.current = false;
        }
        // Drafts of long forms (lib/drafts.js) may hold personal data: gone whenever nobody is logged in
        if (state.status === 'anonymous') {
            clearAllDrafts();
        }
    }, [state.status, queryClient]);

    const value = useMemo(() => ({
        status: state.status,
        error: state.error,
        isAuthenticated: state.status === 'authenticated',
        endedByUser: state.endedByUser,
        startSession: session.start,
        endSession: session.end,
    }), [state]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
