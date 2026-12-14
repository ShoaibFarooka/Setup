import { existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, expect } from '@playwright/test';

export const API = 'http://localhost:5100';

// The accounts the E2E server creates in its temporary database (server/scripts/e2e-accounts.json)
export const accounts = JSON.parse(readFileSync(new URL('../../server/scripts/e2e-accounts.json', import.meta.url), 'utf8'));

export const THEMES = ['light', 'dark'];

export const test = base.extend({
    // loginAs(account): logs in through the API. The refresh cookie lands in this test's browser, and the app
    // restores the session on the next page load. Every test gets its own session: the server replaces the
    // refresh token on each use, so a saved login shared between tests would stop working.
    loginAs: async ({ page }, use) => {
        await use(async (account = accounts.user) => {
            const response = await page.request.post(`${API}/api/auth/login`, {
                data: { identifier: account.username, password: account.password },
            });
            // The status in the message: a refusal (429, too many requests) then shows at once
            expect(response.ok(), `logging in through the API (${response.status()})`).toBe(true);
        });
    },

    // openMenu(): on phones the sidebar is a drawer; this opens it (and does nothing on desktop), in any language
    openMenu: async ({ page, isMobile }, use) => {
        await use(async () => {
            if (isMobile) {
                await page.getByRole('button', { name: /^(Open menu|فتح القائمة)$/ }).click();
            }
        });
    },
});

// Opens every page of this test in a language, as if the user had chosen it before (saved choice).
// Call before the first page.goto().
export const useLanguage = (page, language) => page.addInitScript((code) => {
    localStorage.setItem('language', code);
}, language);

// Waits until the page is ready to be looked at: its heading is there, the web font has loaded and the entry animations
// have ended. Mid-fade, text is partly transparent: axe then measures too little contrast (seen on CI's slower machines).
// Endless animations (spinners, skeletons) are not waited for; one cancelled meanwhile counts as ended.
export const pageReady = async (page, heading) => {
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await animationsDone(page);
};

// Waits for the running entry animations to end. Endless ones (spinners, skeletons) are not waited for; one cancelled
// meanwhile counts as ended.
const animationsDone = (page) => page.evaluate(() => Promise.all(document.getAnimations()
    .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
    .map((animation) => animation.finished.catch(() => {}))));

// dialogOpen(dialog): the dialog is on screen and fully opaque. Visible is not enough: Ant Design's dialog first waits
// at opacity 0 to start its zoom (on the iPhone a moment longer), so axe measured its Save button half faded in.
export const dialogOpen = async (dialog) => {
    await expect(dialog).toBeVisible();
    const opacity = () => dialog.evaluate((element) => {
        let value = 1;
        for (let node = element; node; node = node.parentElement) {
            value *= Number(getComputedStyle(node).opacity);
        }
        return value;
    });
    await expect.poll(opacity, { message: 'the dialog is fully opaque' }).toBe(1);
    await animationsDone(dialog.page());
};

// A PAGES entry's waitFor: one text, or several (a page whose parts load separately), each visible
export const waitForTexts = async (page, waitFor) => {
    for (const text of [waitFor ?? []].flat()) {
        await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
    }
};

// choose(page, select, search, { text, exact }): picks an option of a SearchSelect (an Ant Design select; `select` is
// its combobox, e.g. page.getByRole('combobox', { name: 'Country' })). Types search, clicks the visible option showing
// text (search by default; exact: false finds it inside a longer label), then checks the field shows it. Under load a
// click can land while the list opens or redraws and is ignored, so the pick is tried again until the choice shows,
// within the time limit. It picks only when the choice is not there yet: in a multiple select, clicking a chosen
// option would remove it. Chosen means a single choice's value (.ant-select-content-has-value) or a tag of several
// (.ant-select-selection-item), never the typed text. After it, the list may still be open over what is below: press
// Escape or click elsewhere before the next step.
export const choose = async (page, select, search, { text = search, exact = true } = {}) => {
    const field = select.locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " ant-select ")][1]');
    const chosen = field.locator('.ant-select-content-has-value, .ant-select-selection-item').filter({ hasText: text });
    await expect(async () => {
        if (await chosen.count() === 0) {
            await select.fill(search);
            // The visible list: Ant Design keeps a second, hidden one for screen readers whose options are named by value
            await page.locator('.ant-select-dropdown:visible').getByText(text, { exact }).click({ timeout: 5000 });
        }
        await expect(chosen.first()).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20000 });
};

// chooseMenuItem(page, opener, name): opens a menu with its button (opener) and clicks one of its items, then checks
// that the menu closed, which it does once the item takes the click. The iPhone engine (WebKit) under load sometimes
// loses a tap while the menu opens, and the menu stays open: so the tap is tried again (reopening the menu if it
// closed) until it closes, within the time limit.
export const chooseMenuItem = async (page, opener, name) => {
    const item = page.getByRole('menuitem', { name });
    await expect(async () => {
        if (!await item.isVisible()) {
            await opener.click({ timeout: 5000 });
        }
        await item.click({ timeout: 5000 });
        await expect(item).toBeHidden({ timeout: 2000 });
    }).toPass({ timeout: 20000 });
};

// save(dialog, name = 'Save'): clicks the dialog's button and checks that the dialog closed (the save succeeded). A
// lost tap (see chooseMenuItem) leaves the dialog open with nothing sent, so the button is clicked again; never while
// it is saving (a loading button is disabled), so a slow answer is waited for and the record is never sent twice.
// For a save that should fail (the dialog stays open), click the button directly.
export const save = async (dialog, name = 'Save') => {
    const button = dialog.getByRole('button', { name });
    await expect(async () => {
        // ui/Button is disabled while loading
        if (await dialog.isVisible() && await button.isEnabled()) {
            await button.click({ timeout: 5000 });
        }
        await expect(dialog).toBeHidden({ timeout: 5000 });
    }).toPass({ timeout: 30000 });
};

// openFilters(page): on phones a list's filters and sort are behind a "Filters" button (ui/FilterPanel); this opens
// them, and does nothing on wider screens, where they are always shown
export const openFilters = async (page) => {
    const button = page.getByRole('button', { name: /^(Filters|التصفية)/ });
    if (await button.isVisible()) {
        await button.click();
    }
};

// The E2E server does not send emails: it writes each one to this folder as <recipient>.json (the newest per
// recipient). Same folder as OUTBOX_PATH in server/scripts/e2e-server.js.
const OUTBOX = join(tmpdir(), 'e2e-outbox');

// Forget the last email to this address, so readEmail() waits for a new one
export const clearEmail = (to) => rmSync(join(OUTBOX, `${to}.json`), { force: true });

// readEmail(to) -> { to, subject, text, html }: waits for the email to arrive (it is sent after the API answers)
export const readEmail = async (to) => {
    const file = join(OUTBOX, `${to}.json`);
    await expect.poll(() => existsSync(file), { message: `an email to ${to}` }).toBe(true);
    return JSON.parse(readFileSync(file, 'utf8'));
};

// A long menu for layout checks: adds 40 entries to the sidebar (copies of a menu link) on the current page
export const fillMenu = (page) => page.evaluate(() => {
    const link = document.querySelector('nav a[href="/profile"]');
    for (let i = 1; i <= 40; i++) {
        const copy = link.cloneNode(true);
        copy.removeAttribute('aria-current');
        copy.querySelector('div').textContent = `Extra page ${i}`;
        link.parentElement.insertBefore(copy, link.parentElement.lastElementChild);
    }
});

export { expect };
