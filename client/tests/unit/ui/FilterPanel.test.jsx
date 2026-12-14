import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterPanel } from '@/components/ui';

// The layout (fields in the toolbar on wide screens, behind the button on phones) is CSS, checked by the E2E layout
// tests; here: the button and what it says
describe('FilterPanel', () => {
    test('a button opens and closes the panel it controls, and says how many filters are set', async () => {
        const user = userEvent.setup();
        render(<FilterPanel label="Filters" count={2}><select aria-label="Status" /></FilterPanel>);

        const button = screen.getByRole('button', { name: 'Filters 2' });
        expect(button).toHaveAttribute('aria-expanded', 'false');
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        expect(panel).toContainElement(screen.getByRole('combobox', { name: 'Status' }));

        await user.click(button);
        expect(button).toHaveAttribute('aria-expanded', 'true');
        await user.click(button);
        expect(button).toHaveAttribute('aria-expanded', 'false');
    });

    test('no count while no filter is set', () => {
        render(<FilterPanel label="Filters" count={0}><span /></FilterPanel>);

        expect(screen.getByRole('button', { name: 'Filters' })).toBeInTheDocument();
    });
});
