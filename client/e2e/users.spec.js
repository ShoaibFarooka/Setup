import { API, accounts, chooseMenuItem, expect, openFilters, pageReady, save, test } from './fixtures';

// The admin users list against the real API: pagination, search and the address keeping both.
// The E2E server has the test accounts plus 23 sample users ("Sample User 01" ...). Lists and totals are checked on
// the samples only (?search=sample): the flow tests below create and delete accounts while other tests run.
test.describe('users list (admins)', () => {
    test.beforeEach(async ({ page, loginAs }) => {
        await loginAs(accounts.admin);
        await page.goto('/users?search=sample');
        await pageReady(page, 'Users');
    });

    test('shows the first page with the totals, and the next page continues it', async ({ page }) => {
        await expect(page.getByText('Showing 20 / 23 (Page 1 of 2)')).toBeVisible();

        await page.getByRole('button', { name: 'Next page' }).click();

        await expect(page.getByText('Showing 3 / 23 (Page 2 of 2)')).toBeVisible();
        await expect(page).toHaveURL(/[?&]page=2/);
    });

    test('search narrows the list and survives a reload', async ({ page }) => {
        await page.getByRole('searchbox', { name: 'Search users' }).fill('Sample User 1');

        await expect(page.getByText('Showing 10 / 10 (Page 1 of 1)')).toBeVisible();
        await expect(page).toHaveURL(/search=Sample/);

        await page.reload();
        await pageReady(page, 'Users');
        await expect(page.getByRole('searchbox', { name: 'Search users' })).toHaveValue('Sample User 1');
        await expect(page.getByText('Showing 10 / 10 (Page 1 of 1)')).toBeVisible();
    });

    test('a search without matches says so', async ({ page }) => {
        await page.getByRole('searchbox', { name: 'Search users' }).fill('nobody-by-this-name');

        await expect(page.getByText('No users match "nobody-by-this-name"')).toBeVisible();
    });

    // Ant Design's scroll shadows reach 1px below the table: the box used to scroll up and down by that 1px, showing
    // a scrollbar of its own and taking the mouse wheel from the page
    test('the table scrolls only sideways', async ({ page, browserName, isMobile }) => {
        test.skip(browserName === 'webkit' && isMobile, 'mobile WebKit has no mouse wheel');
        await expect(page.getByText('Showing 20 / 23 (Page 1 of 2)')).toBeVisible();
        const box = page.getByRole('region', { name: 'Users' });
        await box.hover();
        await page.mouse.wheel(0, 200);

        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
        expect(await box.evaluate((el) => ({ top: el.scrollTop, scrollbar: el.offsetWidth - el.clientWidth }))).toEqual({ top: 0, scrollbar: 0 });
    });

    // Straight after each other: the second change keeps the first (useListParams; on iPhones it was lost)
    test('two filters chosen one after the other both stay in the address', async ({ page }) => {
        await openFilters(page);
        await page.getByRole('combobox', { name: 'Role' }).selectOption('user');
        await page.getByRole('combobox', { name: 'Status' }).selectOption('active');

        await expect(page).toHaveURL(/[?&]role=user/);
        await expect(page).toHaveURL(/[?&]status=active/);
        await expect(page.getByText('Showing 20 / 23 (Page 1 of 2)')).toBeVisible();
    });
});

// Managing an account end to end, on an account of its own (created and deleted here, never a shared one). Desktop
// only: the phone project would create a second one at the same time. Each step is checked by what stays on screen
// and by the real API (login refused while deactivated).
test.describe('managing an account (admins)', () => {
    test.skip(({ isMobile }) => isMobile, 'runs on desktop only');

    test('create, deactivate (its login is refused), activate and delete', async ({ page, loginAs, request }) => {
        const id = Date.now().toString(36);
        const account = { name: `Flow Person ${id}`, username: `flow-${id}`, email: `flow-${id}@example.com`, password: 'Flow-Pass-123' };
        const login = () => request.post(`${API}/api/auth/login`, { data: { identifier: account.username, password: account.password } });
        await loginAs(accounts.admin);
        await page.goto(`/users?search=${account.username}`);
        await pageReady(page, 'Users');
        await expect(page.getByText(`No users match "${account.username}"`)).toBeVisible();

        await page.getByRole('button', { name: 'New user' }).click();
        const form = page.getByRole('dialog', { name: 'New user' });
        await form.getByRole('textbox', { name: 'Name', exact: true }).fill(account.name);
        await form.getByRole('textbox', { name: 'Username', exact: true }).fill(account.username);
        await form.getByRole('textbox', { name: 'Email', exact: true }).fill(account.email);
        await form.getByRole('textbox', { name: 'Password', exact: true }).fill(account.password);
        await save(form);
        const row = page.getByRole('row').filter({ hasText: account.name });
        const actions = row.getByRole('button', { name: `Actions for ${account.name}` });
        await expect(row.getByText('Active', { exact: true })).toBeVisible();
        expect((await login()).status()).toBe(200);

        await chooseMenuItem(page, actions, 'Deactivate');
        await page.getByRole('dialog').getByRole('button', { name: 'Deactivate' }).click();
        await expect(row.getByText('Inactive', { exact: true })).toBeVisible();
        const refused = await login();
        expect(refused.status()).toBe(403);
        expect((await refused.json()).message).toBe('This account has been deactivated');

        await chooseMenuItem(page, actions, 'Activate');
        await expect(row.getByText('Active', { exact: true })).toBeVisible();
        expect((await login()).status()).toBe(200);

        await chooseMenuItem(page, actions, 'Delete');
        await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
        await expect(page.getByText(`No users match "${account.username}"`)).toBeVisible();
        expect((await login()).status()).toBe(401);
    });
});

test.describe('users list (other roles)', () => {
    test('a normal user has no Users menu item and the address shows "Access denied"', async ({ page, loginAs, openMenu }) => {
        await loginAs(accounts.user);
        await page.goto('/dashboard');
        await pageReady(page, 'Dashboard');
        await openMenu();

        await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0);

        await page.goto('/users');
        await pageReady(page, 'Access denied');
    });
});
