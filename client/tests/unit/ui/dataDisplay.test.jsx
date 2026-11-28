import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { BarList, DailyChart, StatTile } from '@/components/ui';
import { niceMax } from '@/components/ui/DailyChart/niceMax';
import useElementWidth from '@/hooks/useElementWidth';

describe('StatTile', () => {
    test.each([
        [{ current: 12, previous: 10 }, 'Up 20% from last month'],
        [{ current: 5, previous: 10 }, 'Down 50% from last month'],
        [{ current: 10, previous: 10 }, 'Same as last month'],
        [{ current: 3, previous: 0 }, 'New this month'],
        [{ current: 0, previous: 0 }, 'None yet'],
    ])('a change %o says it in words: %s', (change, words) => {
        render(<StatTile label="Users" value="12" change={change} />);

        expect(screen.getByText(words)).toBeInTheDocument();
    });

    test('a plain hint instead of a change; to makes it a link; texts and digits are the app\'s', () => {
        render(
            <MemoryRouter>
                <StatTile label="Users" value="28" hint="2 inactive" to="/users" />
                <StatTile label="Orders" value="٢" change={{ current: 2, previous: 1 }} texts={{ up: (p) => `+${p}٪` }} formatNumber={(n) => `#${n}`} />
            </MemoryRouter>,
        );

        expect(screen.getByRole('link', { name: 'Users 28 2 inactive' })).toHaveAttribute('href', '/users');
        expect(screen.getByText('+#100٪')).toBeInTheDocument();
    });
});

describe('BarList', () => {
    test('a named, ranked list; the largest bar is full, the others in proportion', () => {
        const { container } = render(<BarList label="Busiest days" items={[{ key: 'a', label: 'Monday', value: 40, detail: 'busiest' }, { key: 'b', label: 'Friday', value: 10 }]} />);

        const list = screen.getByRole('list', { name: 'Busiest days' });
        expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Monday40 · busiest', 'Friday10']);
        const bars = [...container.querySelectorAll('[aria-hidden="true"] > div')].map((bar) => bar.style.inlineSize);
        expect(bars).toEqual(['100%', '25%']);
    });
});

describe('DailyChart', () => {
    const days = Array.from({ length: 10 }, (_, i) => ({ day: `2026-11-${String(i + 10).padStart(2, '0')}`, orders: i, revenue: i * 10 }));
    const metrics = [{ key: 'orders', label: 'Orders' }, { key: 'revenue', label: 'Revenue' }];

    test.each([[0, 4], [3, 4], [7, 8], [37, 40], [101, 200], [1234, 2000]])('niceMax(%i) is a round axis top: %i', (value, top) => {
        expect(niceMax(value)).toBe(top);
    });

    test('a named chart with a hidden table of every day for screen readers', () => {
        render(<DailyChart days={days} metrics={metrics} label="Last 10 days" />);

        expect(screen.getByRole('img', { name: 'Last 10 days: Orders' })).toBeInTheDocument();
        const table = screen.getByRole('table', { name: 'Figures per day' });
        expect(within(table).getAllByRole('row')).toHaveLength(11);
        expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Day', 'Orders', 'Revenue']);
    });

    test('keyboard: focus shows the last day, arrows move through the days; the toggle changes the series', async () => {
        const user = userEvent.setup();
        render(<DailyChart days={days} metrics={metrics} label="Last 10 days" formatDate={(value) => value.slice(0, 10)} />);
        const chart = screen.getByRole('img');

        act(() => chart.focus());
        expect(screen.getByText('2026-11-19', { selector: 'strong' })).toBeInTheDocument();
        fireEvent.keyDown(chart, { key: 'ArrowLeft' });
        expect(screen.getByText('2026-11-18', { selector: 'strong' })).toBeInTheDocument();
        expect(screen.getByText('Orders: 8')).toBeInTheDocument();
        fireEvent.keyDown(chart, { key: 'Home' });
        expect(screen.getByText('2026-11-10', { selector: 'strong' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Revenue' }));
        expect(screen.getByRole('button', { name: 'Revenue' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('img', { name: 'Last 10 days: Revenue' })).toBeInTheDocument();
    });

    test('one series: no toggle', () => {
        render(<DailyChart days={days} metrics={[metrics[0]]} label="Orders" />);

        expect(screen.queryByRole('group')).not.toBeInTheDocument();
    });
});

describe('useElementWidth', () => {
    test('the fallback until measured, then the element\'s width as it resizes', () => {
        let report;
        const original = globalThis.ResizeObserver;
        globalThis.ResizeObserver = class {
            constructor(callback) {
                report = callback;
            }

            observe() {}

            disconnect() {}
        };
        const element = document.createElement('div');
        const { result } = renderHook(() => {
            const [ref, width] = useElementWidth(720);
            ref.current ??= element;
            return width;
        });
        expect(result.current).toBe(720);

        act(() => report([{ contentRect: { width: 412.4 } }]));
        expect(result.current).toBe(412);
        globalThis.ResizeObserver = original;
    });
});
