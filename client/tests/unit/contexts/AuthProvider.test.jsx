import { render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { http } from 'msw';
import AuthProvider from '@/contexts/AuthProvider';
import { session } from '@/lib/session';
import { saveDraft } from '@/lib/drafts';
import { createTestQueryClient } from '../../helpers/renderApp';
import { server } from '../../mocks/server';
import { API, failure, success } from '../../mocks/responses';

// A page anyone may open (no login): it asks for its data at once, while the session check still runs
const PublicPage = () => {
    const query = useQuery({ queryKey: ['public'], queryFn: () => new Promise((resolve) => setTimeout(() => resolve('public data'), 50)) });
    return <p>{query.data ?? 'loading'}</p>;
};

const renderWithAuth = () => {
    const queryClient = createTestQueryClient();
    render(
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <PublicPage />
            </AuthProvider>
        </QueryClientProvider>,
    );
    return queryClient;
};

describe('AuthProvider', () => {
    // A visitor (no session) is not a session that ended: clearing the cache then would drop the public page's request
    test('a visitor opening a public page gets its data: the first session check clears nothing', async () => {
        server.use(http.post(`${API}/api/auth/refresh-token`, () => failure(401, 'Refresh token not found!')));
        renderWithAuth();

        await waitFor(() => expect(session.getState().status).toBe('anonymous'));
        expect(await screen.findByText('public data')).toBeInTheDocument();
    });

    test('when a session ends, the cached data of that user is cleared', async () => {
        server.use(http.post(`${API}/api/auth/refresh-token`, () => success({ token: 'access-token-1' })));
        const queryClient = renderWithAuth();
        await waitFor(() => expect(session.getState().status).toBe('authenticated'));
        queryClient.setQueryData(['private'], 'their data');

        session.end();

        await waitFor(() => expect(queryClient.getQueryData(['private'])).toBeUndefined());
    });

    // Drafts of long forms may hold personal data: the next person at a shared computer must never see them
    test('drafts are cleared whenever nobody is logged in', async () => {
        server.use(http.post(`${API}/api/auth/refresh-token`, () => success({ token: 'access-token-1' })));
        renderWithAuth();
        await waitFor(() => expect(session.getState().status).toBe('authenticated'));
        saveDraft('order', { step: 2, name: 'Ada' });

        session.end();

        await waitFor(() => expect(sessionStorage.getItem('draft:order')).toBeNull());
    });
});
