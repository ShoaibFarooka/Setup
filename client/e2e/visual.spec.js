import { fileURLToPath } from 'node:url';
import { THEMES, accounts, expect, fillMenu, pageReady, test, useLanguage, waitForTexts } from './fixtures';

// Screenshots compared with approved ones (e2e/__screenshots__): an unintended visual change fails the test
// and test-results/ gets the expected, actual and diff images. After an intended design change, look at the new
// screenshots, then accept them with npm run e2e:update.
// Runs per project: desktop at 1440px and 768px, mobile (a phone) at its own size.
const PAGES = [
    { name: 'login', path: '/login', heading: 'Log into your Account', loggedIn: false },
    { name: 'forgot-password', path: '/forgot-password', heading: 'Reset your password', loggedIn: false },
    // Any token shows the form; it is only checked when the form is sent
    { name: 'reset-password', path: `/reset-password?token=${'a'.repeat(64)}`, heading: 'Set a new password', loggedIn: false },
    { name: '404', path: '/this-page-does-not-exist', heading: 'Page not found', loggedIn: false },
    { name: 'dashboard', path: '/dashboard', heading: 'Dashboard', loggedIn: true },
    { name: 'profile', path: '/profile', heading: 'Profile', loggedIn: true },
    // The sample users only: flow tests add and remove accounts meanwhile
    { name: 'users', path: '/users?search=sample', heading: 'Users', loggedIn: true, account: 'admin', waitFor: 'Showing 20 / 23 (Page 1 of 2)' },
    // Every ui component (only in the E2E build): waits for the parts that load on first use (select, table)
    { name: 'ui-kit', path: '/ui-kit', heading: 'UI kit', loggedIn: false, waitFor: ['Saudi Arabia', 'Grace Hopper', 'First tab'], fullPage: true },
];

// Values that change between runs (dates of the test data) are marked data-varies by the page: table cells are
// masked, other elements drawn invisible (screenshot.css), since a mask would take their changing width
const varying = (page) => ({ mask: [page.locator('td[data-varies]')], stylePath: fileURLToPath(new URL('./screenshot.css', import.meta.url)) });

// Behind a dialog's or the menu drawer's backdrop the page is dimmed, so a change there (a renamed app in the
// header) differs from the approved image by less than the default per-pixel colour threshold (0.2) and would pass
// unseen: compared stricter
const BEHIND_BACKDROP = { threshold: 0.05 };

const sizes = (projectName) => (projectName === 'desktop'
    ? [{ label: '1440', viewport: { width: 1440, height: 900 } }, { label: '768', viewport: { width: 768, height: 1024 } }]
    : [{ label: 'phone', viewport: null }]);

for (const theme of THEMES) {
    for (const { name, path, heading, loggedIn, account, waitFor, fullPage = false } of PAGES) {
        test(`${name} looks as approved (${theme})`, async ({ page, loginAs }, testInfo) => {
            await page.emulateMedia({ colorScheme: theme });
            if (loggedIn) {
                await loginAs(account ? accounts[account] : undefined);
            }
            for (const { label, viewport } of sizes(testInfo.project.name)) {
                if (viewport) {
                    await page.setViewportSize(viewport);
                }
                await page.goto(path);
                await pageReady(page, heading);
                await waitForTexts(page, waitFor);
                await expect(page).toHaveScreenshot(`${name}-${theme}-${label}.png`, { ...varying(page), fullPage });
            }
        });
    }

    test(`the "log out of all devices" dialog looks as approved (${theme})`, async ({ page, loginAs }) => {
        await page.emulateMedia({ colorScheme: theme });
        await loginAs();
        await page.goto('/profile');
        await pageReady(page, 'Profile');

        await page.getByRole('button', { name: 'Log out of all devices' }).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();

        await expect(page).toHaveScreenshot(`profile-dialog-${theme}.png`, BEHIND_BACKDROP);
        // Never confirmed: only looked at
        await dialog.getByRole('button', { name: 'Cancel' }).click();
    });

    test(`the edit profile dialog looks as approved (${theme})`, async ({ page, loginAs }) => {
        await page.emulateMedia({ colorScheme: theme });
        await loginAs();
        await page.goto('/profile');
        await pageReady(page, 'Profile');

        await page.getByRole('button', { name: 'Edit' }).click();
        const dialog = page.getByRole('dialog', { name: 'Edit profile' });
        await expect(dialog).toBeVisible();

        await expect(page).toHaveScreenshot(`profile-edit-dialog-${theme}.png`, BEHIND_BACKDROP);
        await dialog.getByRole('button', { name: 'Cancel' }).click();
    });

    test(`the new user dialog looks as approved (${theme})`, async ({ page, loginAs }) => {
        await page.emulateMedia({ colorScheme: theme });
        await loginAs(accounts.admin);
        await page.goto('/users?search=sample');
        await pageReady(page, 'Users');
        // The list behind the dialog has loaded, so the page under it is the same in every run
        await expect(page.getByText('Showing 20 / 23 (Page 1 of 2)')).toBeVisible();

        await page.getByRole('button', { name: 'New user' }).click();
        const dialog = page.getByRole('dialog', { name: 'New user' });
        await expect(dialog).toBeVisible();
        // Moving focus into the dialog sometimes scrolls the long list behind it on a busy run: always from the top
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

        await expect(page).toHaveScreenshot(`users-new-dialog-${theme}.png`, { ...varying(page), ...BEHIND_BACKDROP });
        await dialog.getByRole('button', { name: 'Cancel' }).click();
    });

    test(`the phone menu drawer looks as approved (${theme})`, async ({ page, loginAs, isMobile }) => {
        test.skip(!isMobile, 'phones only');
        await page.emulateMedia({ colorScheme: theme });
        await loginAs();
        await page.goto('/dashboard');
        await pageReady(page, 'Dashboard');

        await page.getByRole('button', { name: 'Open menu' }).click();
        await expect(page.getByRole('button', { name: 'Close menu' })).toBeVisible();

        await expect(page).toHaveScreenshot(`menu-open-${theme}.png`, BEHIND_BACKDROP);
    });
}

// Arabic (right to left): the main page types in the light theme, at every size, and the phone menu drawer
const ARABIC_PAGES = [
    { name: 'login', path: '/login', heading: 'تسجيل الدخول إلى حسابك', loggedIn: false },
    { name: 'reset-password', path: `/reset-password?token=${'a'.repeat(64)}`, heading: 'تعيين كلمة مرور جديدة', loggedIn: false },
    { name: 'dashboard', path: '/dashboard', heading: 'لوحة التحكم', loggedIn: true },
    { name: 'profile', path: '/profile', heading: 'الملف الشخصي', loggedIn: true },
    // The sample users only: flow tests add and remove accounts meanwhile
    { name: 'users', path: '/users?search=sample', heading: 'المستخدمون', loggedIn: true, account: 'admin', waitFor: 'عرض ٢٠ من ٢٣ (الصفحة ١ من ٢)' },
    // The ui components right to left (the page's own texts stay English test content)
    { name: 'ui-kit', path: '/ui-kit', heading: 'UI kit', loggedIn: false, waitFor: ['Saudi Arabia', 'Grace Hopper', 'First tab'], fullPage: true },
];

for (const { name, path, heading, loggedIn, account, waitFor, fullPage = false } of ARABIC_PAGES) {
    test(`${name} in Arabic looks as approved`, async ({ page, loginAs }, testInfo) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await useLanguage(page, 'ar');
        if (loggedIn) {
            await loginAs(account ? accounts[account] : undefined);
        }
        for (const { label, viewport } of sizes(testInfo.project.name)) {
            if (viewport) {
                await page.setViewportSize(viewport);
            }
            await page.goto(path);
            await pageReady(page, heading);
            await waitForTexts(page, waitFor);
            await expect(page).toHaveScreenshot(`${name}-ar-light-${label}.png`, { ...varying(page), fullPage });
        }
    });
}

test('the phone menu drawer in Arabic looks as approved (opens from the right)', async ({ page, loginAs, openMenu, isMobile }) => {
    test.skip(!isMobile, 'phones only');
    await page.emulateMedia({ colorScheme: 'light' });
    await useLanguage(page, 'ar');
    await loginAs();
    await page.goto('/dashboard');
    await pageReady(page, 'لوحة التحكم');

    await openMenu();
    await expect(page.getByRole('button', { name: 'إغلاق القائمة' })).toBeVisible();

    await expect(page).toHaveScreenshot('menu-open-ar-light.png', BEHIND_BACKDROP);
});

// A form dialog right to left: field order, the password's eye, the required marks and the buttons
test('the new user dialog in Arabic looks as approved', async ({ page, loginAs }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await useLanguage(page, 'ar');
    await loginAs(accounts.admin);
    await page.goto('/users?search=sample');
    await pageReady(page, 'المستخدمون');
    await expect(page.getByText('عرض ٢٠ من ٢٣ (الصفحة ١ من ٢)')).toBeVisible();

    await page.getByRole('button', { name: 'مستخدم جديد' }).click();
    const dialog = page.getByRole('dialog', { name: 'مستخدم جديد' });
    await expect(dialog).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

    await expect(page).toHaveScreenshot('users-new-dialog-ar-light.png', { ...varying(page), ...BEHIND_BACKDROP });
    await dialog.getByRole('button', { name: 'إلغاء' }).click();
});

test('the sidebar with many pages looks as approved', async ({ page, loginAs, openMenu }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await loginAs();
    await page.goto('/dashboard');
    await pageReady(page, 'Dashboard');
    await openMenu();
    await fillMenu(page);

    await expect(page).toHaveScreenshot('sidebar-many-pages-light.png');
});
