import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ThemeProvider from '@/contexts/ThemeProvider';
import { UiProvider } from '@/components/ui';
import UiKit from '@/pages/uiKit/UiKit/UiKit';

// The E2E build's UI kit page (e2e/a11y.spec.js, visual.spec.js and ui-kit.spec.js check it in a browser): here
// only that it renders every section, so a broken component shows up in the unit tests too
describe('UI kit page', () => {
    // Its own time limit: it loads Ant Design's select and table on first use, which in the full run with coverage
    // (many test files at once) took about 10 seconds of the 15 every test gets
    test('shows every section and its components', async () => {
        render(
            <ThemeProvider>
                <UiProvider>
                    <MemoryRouter><UiKit /></MemoryRouter>
                </UiProvider>
            </ThemeProvider>,
        );

        expect(screen.getByRole('heading', { level: 1, name: 'UI kit' })).toBeInTheDocument();
        for (const section of ['Buttons', 'Badges', 'Alerts', 'Empty states', 'Form controls', 'Content']) {
            expect(screen.getByRole('heading', { name: section })).toBeInTheDocument();
        }
        // The parts that load on first use
        expect(await screen.findByRole('combobox', { name: 'Country' })).toBeInTheDocument();
        expect(await screen.findByText('Grace Hopper')).toBeInTheDocument();
    }, 30000);
});
