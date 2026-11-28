import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WizardSteps } from '@/components/ui';
import ServerErrors from '@/components/ServerErrors/ServerErrors';
import { ApiError } from '@/lib/apiError';

describe('WizardSteps', () => {
    test('done steps can be opened again; the current one is marked; later ones only through the form', async () => {
        const onOpen = vi.fn();
        const user = userEvent.setup();
        render(<WizardSteps label="Steps" steps={['Customer', 'Items', 'Delivery', 'Review']} current={2} onOpen={onOpen} />);

        const nav = screen.getByRole('navigation', { name: 'Steps' });
        expect(within(nav).getAllByRole('button').map((button) => button.textContent)).toEqual(['1Customer', '2Items']);
        expect(within(nav).getAllByRole('listitem')[2]).toHaveAttribute('aria-current', 'step');

        await user.click(screen.getByRole('button', { name: 'Customer' }));
        expect(onOpen).toHaveBeenCalledWith(0);
    });
});

describe('ServerErrors', () => {
    test('nothing without an error', () => {
        const { container } = render(<ServerErrors error={null} />);

        expect(container).toBeEmptyDOMElement();
    });

    test('the message and each field\'s message once, in one alert', () => {
        const error = new ApiError({ status: 400, message: 'Request validation failed', errors: { email: 'Enter a valid email address', backup: 'Enter a valid email address', count: 3 } });
        render(<ServerErrors error={error} />);

        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Request validation failed');
        expect(within(alert).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Enter a valid email address']);
    });
});
