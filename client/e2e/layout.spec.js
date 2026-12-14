import { accounts, expect, pageReady, test, useLanguage, waitForTexts } from './fixtures';
import { PAGES } from './pages';

// Layout checks on every page (pages.js), in both languages, on every project, the phones above all (most people use
// the app on one).
// Screenshots show how a page looks at one size; these catch, on any screen, what a phone user feels:
// - the page is never wider than the screen (it would move sideways while scrolling);
// - on phones, text fields have 16px text or more (iPhones zoom the whole page into a smaller one, and stay zoomed);
// - on phones, a searchable dropdown opens its list below its field and on screen, also above a keyboard;
// - with reduced motion, Ant Design's lists and menus still open on screen.

// What sticks out of the screen sideways (outside boxes that scroll sideways on purpose, like wide tables), and the
// fields with small text: described by tag, class and text, so a failure says where to look
const measure = (page) => page.evaluate(() => {
    const describe = (element) => `${element.tagName.toLowerCase()}.${String(element.className).split(' ')[0]} "${(element.getAttribute('aria-label') || element.textContent || '').trim().slice(0, 30)}"`;
    const shown = (element) => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden';
    };
    const scrolledSideways = (element) => {
        for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
            if (getComputedStyle(parent).overflowX !== 'visible') {
                return true;
            }
        }
        return false;
    };
    const all = [...document.querySelectorAll('body *')].filter(shown);
    return {
        pageWidth: document.documentElement.scrollWidth,
        screenWidth: window.innerWidth,
        outside: all.filter((element) => !scrolledSideways(element))
            .filter((element) => element.getBoundingClientRect().right > window.innerWidth + 1 || element.getBoundingClientRect().left < -1)
            .slice(0, 5).map(describe),
        smallFields: all.filter((element) => element.matches('input:not([type=checkbox], [type=radio], [type=file]), textarea, select'))
            .filter((element) => parseFloat(getComputedStyle(element).fontSize) < 16)
            .map((element) => `${describe(element)} ${getComputedStyle(element).fontSize}`),
    };
});

const expectToFit = async (page, isMobile) => {
    const { pageWidth, screenWidth, outside, smallFields } = await measure(page);
    // innerWidth counts a desktop scrollbar, scrollWidth does not: the page may be narrower, never wider
    expect({ widerBy: Math.max(0, pageWidth - screenWidth), outside }, 'the page is no wider than the screen').toEqual({ widerBy: 0, outside: [] });
    if (isMobile) {
        expect(smallFields, 'text fields have 16px text on phones (iPhones zoom into smaller)').toEqual([]);
    }
};

for (const language of ['en', 'ar']) {
    for (const { name, path, loggedIn, account, ...texts } of PAGES) {
        const { heading, waitFor } = language === 'ar' ? texts.ar : texts;

        test(`${name} fits the screen${language === 'ar' ? ' (Arabic)' : ''}`, async ({ page, loginAs, isMobile }) => {
            if (language === 'ar') {
                await useLanguage(page, 'ar');
            }
            if (loggedIn) {
                await loginAs(account ? accounts[account] : undefined);
            }
            await page.goto(path);
            await pageReady(page, heading);
            await waitForTexts(page, waitFor);

            await expectToFit(page, isMobile);
        });
    }
}

// The form dialogs: their fields need 16px text on phones too
for (const { path, heading, account, button, dialog } of [
    { path: '/users?search=sample', heading: 'Users', account: 'admin', button: 'New user', dialog: 'New user' },
    { path: '/profile', heading: 'Profile', account: 'user', button: 'Edit', dialog: 'Edit profile' },
]) {
    test(`the ${dialog.toLowerCase()} dialog fits the screen`, async ({ page, loginAs, isMobile }) => {
        await loginAs(accounts[account]);
        await page.goto(path);
        await pageReady(page, heading);
        await page.getByRole('button', { name: button }).click();
        const form = page.getByRole('dialog', { name: dialog });
        await expect(form).toBeVisible();
        await expect(form.locator('[aria-busy="true"]')).toHaveCount(0);

        await expectToFit(page, isMobile);
    });
}

// A searchable dropdown opens its list and the keyboard together (it has a search box). On a phone the field first
// moves to the top of the screen, so the list opens below it, on screen, and over neither the field nor its label.
// Emulated phones have no keyboard: it is imitated by making the screen as short as the space a keyboard leaves
// (Android with interactive-widget=resizes-content in index.html; iPhones keep the field at the top instead).
// Also with the phone's "Remove animations" (reduced motion): lists once opened off screen there (base.css).
for (const reducedMotion of ['no-preference', 'reduce']) {
    test(`on phones a searchable dropdown opens below its field, on screen, also above a keyboard${reducedMotion === 'reduce' ? ' (reduced motion)' : ''}`, async ({ page, isMobile }) => {
        test.skip(!isMobile, 'phones only');
        await page.emulateMedia({ reducedMotion });
        await page.goto('/ui-kit');
        await pageReady(page, 'UI kit');

        // The UI kit's Country field, half a long page down
        const field = page.getByRole('combobox', { name: 'Country', exact: true });
        await field.tap();
        const list = page.locator('.ant-select-dropdown:visible');
        await expect(list.getByText('Afghanistan')).toBeVisible();

        const onScreen = async () => {
            const viewport = page.viewportSize();
            const fieldBox = await page.locator('.ant-select').filter({ has: field }).boundingBox();
            const listBox = await list.boundingBox();
            const label = await page.locator('label').filter({ hasText: /^Country$/ }).boundingBox();
            return {
                labelShown: label.y >= 0,
                listBelowField: listBox.y >= fieldBox.y + fieldBox.height - 1,
                listOnScreen: listBox.y >= 0 && listBox.y + listBox.height <= viewport.height,
            };
        };
        await expect.poll(onScreen).toEqual({ labelShown: true, listBelowField: true, listOnScreen: true });

        // The keyboard: about 45% of the screen's height
        const { width, height } = page.viewportSize();
        await page.setViewportSize({ width, height: Math.round(height * 0.55) });
        await expect.poll(onScreen).toEqual({ labelShown: true, listBelowField: true, listOnScreen: true });
    });
}

// Menus are Ant Design popups too, placed the same way: with reduced motion a menu opens on screen, next to its button
test('with reduced motion a menu opens on screen', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/ui-kit');
    await pageReady(page, 'UI kit');

    const button = page.getByRole('button', { name: 'Menu', exact: true });
    await button.click();
    const item = page.getByRole('menuitem', { name: 'Edit' });
    await expect(item).toBeVisible();
    const viewport = page.viewportSize();
    const buttonBox = await button.boundingBox();
    const itemBox = await item.boundingBox();
    expect(itemBox.x >= 0 && itemBox.x + itemBox.width <= viewport.width && itemBox.y >= 0 && itemBox.y + itemBox.height <= viewport.height, 'menu on screen').toBe(true);
    expect(Math.abs(itemBox.y - (buttonBox.y + buttonBox.height)) < 200, 'menu next to its button').toBe(true);
});
