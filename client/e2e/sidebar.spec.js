import { expect, fillMenu, pageReady, test } from './fixtures';
// Plain JavaScript with no imports, so Playwright can load it as it is
import { APP_NAME } from '../src/constants/appConstants.js';

// A project with many pages: the menu scrolls between the logo and the footer, which stay in view.
// The app's own menu is short, so the test adds 40 more entries to the page (fillMenu).
const inViewport = async (page, locator) => {
    const box = await locator.boundingBox();
    const { height } = page.viewportSize();
    return Boolean(box) && box.y >= 0 && box.y + box.height <= height;
};

test('with many pages only the menu scrolls; the logo and the footer stay in view', async ({ page, loginAs, openMenu }) => {
    await loginAs();
    await page.goto('/dashboard');
    await pageReady(page, 'Dashboard');
    await openMenu();
    await fillMenu(page);

    const nav = page.getByRole('navigation');
    const themeToggle = nav.getByRole('button', { name: /^Theme:/ });
    const logOut = nav.getByRole('button', { name: 'Log out' });
    const menu = logOut.locator('..');

    // The menu is taller than its box, so it scrolls
    expect(await menu.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
    expect(await inViewport(page, themeToggle)).toBe(true);
    expect(await inViewport(page, logOut)).toBe(false);

    await menu.evaluate((element) => element.scrollTo({ top: element.scrollHeight }));

    await expect(logOut).toBeInViewport();
    expect(await inViewport(page, themeToggle)).toBe(true);
    expect(await inViewport(page, nav.getByText(APP_NAME).first())).toBe(true);
});

// Real projects have longer names than the placeholder: the name wraps inside the sidebar's padding, and the logo
// tile keeps its size. The name is swapped in the page (APP_NAME is built in).
test('a long app name wraps inside the sidebar; the logo tile keeps its size', async ({ page, loginAs, isMobile }) => {
    test.skip(isMobile, 'the desktop sidebar');
    await loginAs();
    await page.goto('/dashboard');
    await pageReady(page, 'Dashboard');

    const nav = page.getByRole('navigation');
    // Marked, since a locator by the old text would no longer find it
    await nav.getByText(APP_NAME, { exact: true }).first().evaluate((element) => {
        element.textContent = 'Northern Region Passenger Service';
        element.dataset.longName = '';
    });
    const name = nav.locator('[data-long-name]');
    const tile = name.locator('xpath=preceding-sibling::*[local-name()="svg"]');

    const sidebar = await nav.boundingBox();
    const tileBox = await tile.boundingBox();
    const nameBox = await name.boundingBox();
    const padding = 16;
    expect(tileBox.width).toBe(44);
    expect(tileBox.x).toBeGreaterThanOrEqual(sidebar.x + padding);
    expect(nameBox.x + nameBox.width).toBeLessThanOrEqual(sidebar.x + sidebar.width - padding);
    // Wrapped: more than one line
    expect(nameBox.height).toBeGreaterThan(30);
});
