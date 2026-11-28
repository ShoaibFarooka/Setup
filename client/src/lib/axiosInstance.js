import axios from 'axios';
import { appConfig } from '@/config/appConfig';
import { session } from './session';
import { toApiError } from './apiError';
import { getLanguage } from './i18n';

// Request options used by the services:
//   skipAuth: send no access token (login, refresh)
//   skipRefresh: a 401 is final, do not try to refresh the session first
const client = axios.create({
    baseURL: appConfig.apiUrl,
    // Sends and receives the refresh token cookie
    withCredentials: true,
});

client.interceptors.request.use((request) => {
    // The server answers in this language (its messages, and emails it sends because of this request)
    request.headers['Accept-Language'] = getLanguage();
    const { accessToken } = session.getState();
    if (accessToken && !request.skipAuth) {
        request.headers.Authorization = `Bearer ${accessToken}`;
        // Remembered so a 401 can tell whether the token has been replaced since (see below)
        request.sentToken = accessToken;
    }
    return request;
});

// Only one refresh at a time: the server replaces the refresh token on every refresh, so a second refresh
// sent with the old cookie would fail and log the user out. In this tab: one shared request (refreshing). Across
// tabs (they share the cookie): a browser lock, so a second tab waits and then sends the new cookie. Browsers
// without the Locks API refresh without it.
let refreshing = null;
const inTurn = (refresh) => (globalThis.navigator?.locks?.request ? navigator.locks.request('session-refresh', refresh) : refresh());

// The server refused the login itself (401: no valid refresh token; 403: not allowed). Any other failure (the server
// restarting or busy, its database away, a rate limit) says nothing about the login.
const refusesLogin = (error) => error.status === 401 || error.status === 403;

// New access token from the refresh token cookie. A refused login ends the session. Another failure keeps a running
// session (only the request that needed the refresh fails), and while restoring after a page load it is reported
// ('unreachable', with "Try again") instead of being taken for a logout.
export const refreshSession = () => {
    refreshing ??= inTurn(() => client.post('/api/auth/refresh-token', null, { skipAuth: true, skipRefresh: true }))
        .then((response) => {
            const { token } = response.data.data;
            session.start(token);
            return token;
        })
        .catch((error) => {
            const apiError = toApiError(error);
            if (refusesLogin(apiError)) {
                session.end();
            } else if (session.getState().status === 'checking') {
                session.unreachable(apiError);
            }
            throw apiError;
        })
        .finally(() => {
            refreshing = null;
        });

    return refreshing;
};

// After a page load, and "Try again" when the server could not answer: the session from the refresh cookie
export const restoreSession = () => {
    session.check();
    return refreshSession().catch(() => {});
};

// An expired access token (401) is refreshed once and the request sent again.
// Every failure leaves here as an ApiError.
client.interceptors.response.use(undefined, async (error) => {
    const request = error.config;

    // A file request (api.file) gets its error body as a Blob too: read the server's JSON out of it, so the failure
    // carries its message and field errors like any other
    if (typeof Blob !== 'undefined' && error.response?.data instanceof Blob) {
        try {
            error.response.data = JSON.parse(await error.response.data.text());
        } catch {
            error.response.data = null;
        }
    }

    if (error.response?.status === 401 && request && !request.skipRefresh && !request.retried) {
        request.retried = true;
        try {
            // A request sent before another one refreshed the session only needs the new token, not another refresh
            const { accessToken } = session.getState();
            const token = accessToken && accessToken !== request.sentToken ? accessToken : await refreshSession();
            request.headers.Authorization = `Bearer ${token}`;
            return await client(request);
        } catch (retryError) {
            throw toApiError(retryError);
        }
    }

    throw toApiError(error);
});

// Successful responses are { success: true, message, data }; these return `data`
const unwrap = (response) => response.data.data;

export const api = {
    get: (url, options) => client.get(url, options).then(unwrap),
    post: (url, body, options) => client.post(url, body, options).then(unwrap),
    put: (url, body, options) => client.put(url, body, options).then(unwrap),
    patch: (url, body, options) => client.patch(url, body, options).then(unwrap),
    delete: (url, options) => client.delete(url, options).then(unwrap),
    // A file the server sends itself (a PDF, a CSV) instead of the JSON body -> a Blob. Failures are ApiErrors like
    // any other request. The browser hides Content-Disposition from other origins unless the server's CORS exposes
    // it, so callers name the file themselves (saveFile(blob, name) in utils/fileUtils.js).
    file: (method, url, body, options) => client.request({ method, url, data: body, responseType: 'blob', ...options })
        .then((response) => response.data),
};
