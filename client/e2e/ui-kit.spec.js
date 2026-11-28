import { choose, expect, pageReady, test } from './fixtures';

// The controls of the UI kit page (/ui-kit, only in the E2E build) that need a real browser: the searchable select
// (Ant Design), picked with choose() as a project's forms will be
test.describe('SearchSelect', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/ui-kit');
        await pageReady(page, 'UI kit');
    });

    test('typing narrows the list; choose() picks one and the field shows it', async ({ page }) => {
        const country = page.getByRole('combobox', { name: 'Country', exact: true });

        await choose(page, country, 'Port', { text: 'Portugal' });

        const field = country.locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " ant-select ")][1]');
        await expect(field.locator('.ant-select-content-has-value')).toHaveText('Portugal');
    });

    test('multiple: choose() adds to the choices, and choosing one that is there keeps it', async ({ page }) => {
        const countries = page.getByRole('combobox', { name: 'Countries' });
        const field = countries.locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " ant-select ")][1]');

        await choose(page, countries, 'Swe', { text: 'Sweden' });
        // Already chosen (the page starts with it): choose() leaves it, instead of clicking it away
        await choose(page, countries, 'Saudi', { text: 'Saudi Arabia' });
        await page.keyboard.press('Escape');

        await expect(field.locator('.ant-select-selection-item')).toHaveText(['Saudi Arabia', 'Sweden']);
    });

    test('says when nothing matches', async ({ page }) => {
        await page.getByRole('combobox', { name: 'Country', exact: true }).fill('Atlantis');

        await expect(page.locator('.ant-select-dropdown:visible').getByText('Nothing found')).toBeVisible();
    });
});
