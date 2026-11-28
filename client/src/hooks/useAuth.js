import { useContext } from 'react';
import { AuthContext } from '@/contexts/authContext';

// { status, error, isAuthenticated, endedByUser, startSession(token), endSession({ byUser }) }
// status: 'checking' (restoring after a page load), 'authenticated', 'anonymous', or 'unreachable' (the server could
// not answer while restoring; error: the ApiError)
const useAuth = () => {
    const auth = useContext(AuthContext);
    if (!auth) {
        throw new Error('useAuth must be used inside <AuthProvider>');
    }
    return auth;
};

export default useAuth;
