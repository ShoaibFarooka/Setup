import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ThemeProvider from '@/contexts/ThemeProvider';
import { FormField, SearchSelect, UiProvider } from '@/components/ui';

const COUNTRIES = [
    { value: 'PK', label: 'Pakistan' },
    { value: 'PT', label: 'Portugal' },
    { value: 'SA', label: 'Saudi Arabia' },
];

// Controlled like in a form, inside a FormField
const Field = ({ initial = '', error, onValue = () => {}, ...props }) => {
    const [value, setValue] = useState(initial);
    return (
        <FormField label="Country" error={error}>
            <SearchSelect
                options={COUNTRIES}
                value={value}
                onChange={(next) => {
                    setValue(next);
                    onValue(next);
                }}
                {...props}
            />
        </FormField>
    );
};

const renderUi = (ui) => {
    render(<ThemeProvider><UiProvider>{ui}</UiProvider></ThemeProvider>);
    return userEvent.setup();
};

// Ant Design keeps a second, hidden list for screen readers whose options are named by value: pick from the visible
// list (the newest dropdown), by its text. In jsdom the list of an earlier open can stay in the page.
const openList = () => [...document.querySelectorAll('.ant-select-dropdown')].at(-1);
const option = (text) => within(openList()).getByText(text);

describe('SearchSelect', () => {
    test('is the labelled control of its FormField; typing narrows the choices by label', async () => {
        const onValue = vi.fn();
        const user = renderUi(<Field onValue={onValue} />);
        // Its code loads on first use
        const box = await screen.findByRole('combobox', { name: 'Country' });

        await user.type(box, 'po');
        await waitFor(() => expect(within(openList()).queryByText('Pakistan')).not.toBeInTheDocument());
        await user.click(option('Portugal'));

        expect(onValue).toHaveBeenLastCalledWith('PT');
    });

    test('multiple: several choices, as an array', async () => {
        const onValue = vi.fn();
        const user = renderUi(<Field multiple initial={[]} onValue={onValue} />);
        const box = await screen.findByRole('combobox', { name: 'Country' });

        await user.click(box);
        await user.click(option('Pakistan'));
        await user.click(option('Saudi Arabia'));

        expect(onValue).toHaveBeenLastCalledWith(['PK', 'SA']);
    });

    // The options come from the server for what was typed: nothing is filtered here
    test('onSearch: asks for what is typed and shows the options it gets', async () => {
        const onSearch = vi.fn();
        const user = renderUi(<Field onSearch={onSearch} options={[{ value: 'x', label: 'Found on the server' }]} />);
        const box = await screen.findByRole('combobox', { name: 'Country' });

        await user.type(box, 'zz');

        expect(onSearch).toHaveBeenLastCalledWith('zz');
        expect(option('Found on the server')).toBeInTheDocument();
    });

    test('says when nothing matches, and while it is loading', async () => {
        const user = renderUi(
            <>
                <Field notFoundText="No such country" />
                <FormField label="Company"><SearchSelect options={[]} loading loadingText="Fetching" /></FormField>
            </>,
        );

        await user.type(await screen.findByRole('combobox', { name: 'Country' }), 'xyz');
        expect(option('No such country')).toBeInTheDocument();

        await user.click(screen.getByRole('combobox', { name: 'Company' }));
        expect(option('Fetching')).toBeInTheDocument();
    });

    test('an error in its FormField marks it invalid and describes it', async () => {
        renderUi(<Field error="Choose a country" />);

        const box = await screen.findByRole('combobox', { name: 'Country' });

        expect(box).toHaveAttribute('aria-invalid', 'true');
        // Ant Design's own error look (the red border)
        expect(box.closest('.ant-select')).toHaveClass('ant-select-status-error');
        expect(box).toHaveAccessibleDescription('Choose a country');
    });

    describe('on opening', () => {
        const matchMedia = window.matchMedia;
        const scrollIntoView = vi.fn();

        beforeEach(() => {
            scrollIntoView.mockClear();
            Element.prototype.scrollIntoView = scrollIntoView;
        });

        afterEach(() => {
            window.matchMedia = matchMedia;
            delete Element.prototype.scrollIntoView;
            document.body.style.paddingBlockEnd = '';
            // (the own value a test gave it; the prototype's stays)
            delete document.documentElement.scrollHeight;
        });

        // The keyboard opens with the list and covers the lower half of a phone's screen: the field goes to the top
        test('on a touch screen the field moves to the top of the screen, so the list has room below it', async () => {
            window.matchMedia = (query) => ({ ...matchMedia(query), matches: query === '(pointer: coarse)' });
            const onOpenChange = vi.fn();
            const user = renderUi(<Field onOpenChange={onOpenChange} />);
            const box = await screen.findByRole('combobox', { name: 'Country' });

            await user.click(box);

            expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
            expect(scrollIntoView.mock.contexts[0]).toContainElement(box);
            expect(onOpenChange).toHaveBeenCalledWith(true);
            // A shorter list, so it fits under the field with the keyboard open
            expect(openList().querySelector('.ant-select-dropdown-list-holder')).toHaveStyle({ maxHeight: '200px' });
        });

        // jsdom has no layout: a page exactly one screen tall (it cannot scroll) with the field 600px down needs all
        // 600px as room at its end
        test('a page too short to scroll gets the room it lacks while the list is open, and loses it on close', async () => {
            window.matchMedia = (query) => ({ ...matchMedia(query), matches: query === '(pointer: coarse)' });
            const user = renderUi(<Field />);
            const box = await screen.findByRole('combobox', { name: 'Country' });
            const select = box.closest('.ant-select');
            select.getBoundingClientRect = () => ({ top: 600 });
            Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: window.innerHeight });

            await user.click(box);
            expect(document.body.style.paddingBlockEnd).toBe('600px');

            await user.click(option('Portugal'));
            await waitFor(() => expect(document.body.style.paddingBlockEnd).toBe(''));
        });

        test('with a mouse the page stays where it is', async () => {
            const user = renderUi(<Field />);
            const box = await screen.findByRole('combobox', { name: 'Country' });

            await user.click(box);

            expect(option('Pakistan')).toBeInTheDocument();
            expect(scrollIntoView).not.toHaveBeenCalled();
            expect(openList().querySelector('.ant-select-dropdown-list-holder')).toHaveStyle({ maxHeight: '256px' });
            expect(document.body.style.paddingBlockEnd).toBe('');
        });
    });
});

describe('SearchSelect texts', () => {
    // Its own words come from UiProvider, in the app's language (App.jsx passes them translated)
    test('"nothing found" in the language UiProvider gives it', async () => {
        render(
            <ThemeProvider>
                <UiProvider texts={{ noOptions: 'لا توجد نتائج' }}>
                    <FormField label="Country"><SearchSelect options={COUNTRIES} /></FormField>
                </UiProvider>
            </ThemeProvider>,
        );
        const user = userEvent.setup();

        await user.type(await screen.findByRole('combobox', { name: 'Country' }), 'xyz');

        expect(option('لا توجد نتائج')).toBeInTheDocument();
    });
});
