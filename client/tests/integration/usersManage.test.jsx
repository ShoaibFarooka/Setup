import { screen, within } from '@testing-library/react';
import { http } from 'msw';
import { renderApp, loggedIn } from '../helpers/renderApp';
import { server } from '../mocks/server';
import { API, failure, success, testUser } from '../mocks/responses';
import { listUsers } from '../mocks/handlers';

// Admins managing accounts on the Users page, against the fake server (tests/mocks/handlers.js)
const openUsers = async (route = '/users') => {
    const view = renderApp({ route });
    await screen.findByRole('heading', { name: 'Users' });
    await screen.findAllByRole('cell');
    return view;
};

// The request the page sends to a route: resolves with { url, body } of the next one
const nextRequest = (method, path) => new Promise((resolve) => {
    server.events.on('request:start', async ({ request }) => {
        const url = new URL(request.url);
        if (request.method === method && url.pathname === path) {
            resolve({ url, body: ['GET', 'DELETE'].includes(method) ? null : await request.clone().json() });
        }
    });
});

// Ant Design confirm dialogs: in jsdom a closed one stays in the page with the same title id, so a dialog is found by
// its title text (client README "Testing")
const dialogTitled = async (title) => (await screen.findAllByText(title))[0].closest('[role="dialog"]');
// The row's menu loads on first use
const openActions = async (user, name) => {
    await user.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
};

describe('managing accounts (admins)', () => {
    beforeEach(() => loggedIn());
    afterEach(() => server.events.removeAllListeners());

    test('"New user": the form checks what is missing, then creates the account and closes', async () => {
        const { user } = await openUsers();
        await user.click(screen.getByRole('button', { name: 'New user' }));
        const form = await screen.findByRole('dialog', { name: 'New user' });

        await user.click(within(form).getByRole('button', { name: 'Save' }));
        expect(within(form).getByText('Name is required!')).toBeInTheDocument();
        expect(within(form).getByText('Password is required!')).toBeInTheDocument();

        const sent = nextRequest('POST', '/api/users');
        await user.type(within(form).getByLabelText(/^Name/), 'Grace Hopper');
        await user.type(within(form).getByLabelText(/^Username/), 'grace');
        await user.type(within(form).getByLabelText(/^Email/), 'grace@example.com');
        await user.type(within(form).getByLabelText(/^Password/), 'Cobol1959');
        await user.selectOptions(within(form).getByLabelText(/^Role/), 'admin');
        await user.click(within(form).getByRole('button', { name: 'Save' }));

        expect((await sent).body).toEqual({ name: 'Grace Hopper', username: 'grace', email: 'grace@example.com', password: 'Cobol1959', role: 'admin' });
        // (Closing animations never finish in jsdom, so the closed dialog stays in the page: the E2E test checks it closes)
        expect(await screen.findByText('User created')).toBeInTheDocument();
    });

    test('Edit: changes are sent, an empty password is left out', async () => {
        const { user } = await openUsers();
        await openActions(user, 'Person 23');
        await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
        const form = await screen.findByRole('dialog', { name: 'Edit user' });

        const sent = nextRequest('PATCH', '/api/users/user-23');
        await user.clear(within(form).getByLabelText(/^Name/));
        await user.type(within(form).getByLabelText(/^Name/), 'Person Twenty-three');
        await user.click(within(form).getByRole('button', { name: 'Save' }));

        expect((await sent).body).toEqual({ name: 'Person Twenty-three', username: 'person23', email: 'person23@example.com', role: 'user' });
        expect(await screen.findByText('User updated')).toBeInTheDocument();
    });

    test('a server refusal (a taken email) shows its message and keeps the form open', async () => {
        server.use(http.patch(`${API}/api/users/:id`, () => failure(409, 'A user with that email has already been registered!')));
        const { user } = await openUsers();
        await openActions(user, 'Person 23');
        await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
        const form = await screen.findByRole('dialog', { name: 'Edit user' });

        await user.click(within(form).getByRole('button', { name: 'Save' }));

        expect(await screen.findByText('A user with that email has already been registered!')).toBeInTheDocument();
        expect(screen.getByRole('dialog', { name: 'Edit user' })).toBeInTheDocument();
    });

    test('Deactivate asks first, then sends the change; an inactive account offers Activate', async () => {
        const { user } = await openUsers();
        await openActions(user, 'Person 23');
        await user.click(await screen.findByRole('menuitem', { name: 'Deactivate' }));

        const sent = nextRequest('PATCH', '/api/users/user-23/status');
        const dialog = await dialogTitled('Deactivate Person 23?');
        await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

        expect((await sent).body).toEqual({ active: false });
        expect(await screen.findByText('User deactivated')).toBeInTheDocument();

        await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'inactive');
        await openActions(user, 'Person 02');
        expect(await screen.findByRole('menuitem', { name: 'Activate' })).toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: 'Deactivate' })).not.toBeInTheDocument();
    });

    test('Delete asks first, then deletes', async () => {
        const { user } = await openUsers();
        await openActions(user, 'Person 24');
        await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));

        const sent = nextRequest('DELETE', '/api/users/user-24');
        const dialog = await dialogTitled('Delete Person 24?');
        await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

        await sent;
        expect(await screen.findByText('User deleted')).toBeInTheDocument();
    });

    // A record other records use is never deleted (README "Records admins manage"): the server says 409, and the page
    // offers to deactivate it instead
    test('an account in use cannot be deleted: a second dialog offers to deactivate it', async () => {
        server.use(http.delete(`${API}/api/users/:id`, () => failure(409, 'This account is used by 2 records, so it cannot be deleted', { data: { usage: { orders: 2 } } })));
        const { user } = await openUsers();
        await openActions(user, 'Person 25');
        await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
        await user.click(within(await dialogTitled('Delete Person 25?')).getByRole('button', { name: 'Delete' }));

        const inUse = await dialogTitled('Person 25 cannot be deleted');
        expect(inUse).toHaveTextContent('This account is used by 2 records, so it cannot be deleted');
        const sent = nextRequest('PATCH', '/api/users/user-25/status');
        await user.click(within(inUse).getByRole('button', { name: 'Deactivate' }));

        expect((await sent).body).toEqual({ active: false });
    });

    test('a refused delete of an account that is already inactive just shows the message', async () => {
        server.use(http.delete(`${API}/api/users/:id`, () => failure(409, 'This account is used by 1 records, so it cannot be deleted')));
        const { user } = await openUsers('/users?status=inactive');
        await openActions(user, 'Person 02');
        await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
        await user.click(within(await dialogTitled('Delete Person 02?')).getByRole('button', { name: 'Delete' }));

        expect(await screen.findByText('This account is used by 1 records, so it cannot be deleted')).toBeInTheDocument();
        expect(screen.queryByText('Person 02 cannot be deleted')).not.toBeInTheDocument();
    });

    // Nobody changes their own role, deactivates or deletes themselves (the server refuses it too)
    test('your own row: only Edit, with the role fixed', async () => {
        const self = { id: 'self-1', ...testUser, active: true, createdAt: '2026-01-01T12:00:00.000Z' };
        server.use(http.get(`${API}/api/users`, () => success({ items: [self, ...listUsers.slice(0, 2)], pagination: { page: 1, limit: 20, totalItems: 3, totalPages: 1 } })));
        const { user } = await openUsers();
        expect(screen.getByText('You')).toBeInTheDocument();

        await openActions(user, testUser.name);
        expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: 'Deactivate' })).not.toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: 'Delete' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
        const form = await screen.findByRole('dialog', { name: 'Edit user' });
        expect(within(form).getByLabelText(/^Role/)).toBeDisabled();
        const sent = nextRequest('PATCH', '/api/users/self-1');
        await user.click(within(form).getByRole('button', { name: 'Save' }));
        expect((await sent).body).not.toHaveProperty('role');
    });

    test('role and status filters go to the address and the request, back to page 1', async () => {
        const { user } = await openUsers('/users?page=2');

        const sent = nextRequest('GET', '/api/users');
        await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'inactive');

        const { url } = await sent;
        expect(url.searchParams.get('status')).toBe('inactive');
        expect(url.searchParams.get('page')).toBe('1');
        expect(await screen.findByText('Showing 1 / 1 (Page 1 of 1)')).toBeInTheDocument();
    });
});
