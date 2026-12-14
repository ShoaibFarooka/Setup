import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import useDebouncedValue from '@/hooks/useDebouncedValue';
import useListParams from '@/hooks/useListParams';
import useSearchBox from '@/hooks/useSearchBox';

describe('useDebouncedValue', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    test('changes only after the value stopped changing for the delay', () => {
        const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), { initialProps: { value: 'a' } });

        rerender({ value: 'ab' });
        act(() => vi.advanceTimersByTime(200));
        rerender({ value: 'abc' });
        act(() => vi.advanceTimersByTime(200));
        expect(result.current).toBe('a');

        act(() => vi.advanceTimersByTime(100));
        expect(result.current).toBe('abc');
    });
});

describe('useListParams', () => {
    // The hook plus the current address, inside a router starting at `url`
    const renderParams = (url = '/users') => renderHook(() => ({ list: useListParams({ defaultSort: '-createdAt' }), location: useLocation() }), {
        wrapper: ({ children }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>,
    });

    test('defaults when the address has nothing: page 1, no search, the default sort', () => {
        const { result } = renderParams();

        expect(result.current.list).toMatchObject({ page: 1, search: '', sort: '-createdAt' });
    });

    test('reads the address; a broken page number counts as page 1', () => {
        expect(renderParams('/users?page=3&search=ada&sort=name').result.current.list).toMatchObject({ page: 3, search: 'ada', sort: 'name' });
        expect(renderParams('/users?page=abc').result.current.list.page).toBe(1);
        expect(renderParams('/users?page=-2').result.current.list.page).toBe(1);
    });

    test('changing the page writes it to the address', () => {
        const { result } = renderParams();

        act(() => result.current.list.setPage(2));

        expect(result.current.location.search).toBe('?page=2');
    });

    test('a new search or sort goes back to page 1; defaults are left out of the address', () => {
        const { result } = renderParams('/users?page=3');

        act(() => result.current.list.setSearch('ada'));
        expect(result.current.location.search).toBe('?search=ada');

        act(() => result.current.list.setSort('name'));
        expect(result.current.location.search).toBe('?search=ada&sort=name');

        act(() => result.current.list.setSort('-createdAt'));
        act(() => result.current.list.setSearch(''));
        expect(result.current.location.search).toBe('');
    });

    describe('filters', () => {
        const renderFilters = (url = '/users') => renderHook(() => ({
            list: useListParams({ defaultSort: '-createdAt', filters: ['role', 'status'] }),
            location: useLocation(),
        }), { wrapper: ({ children }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter> });

        test('each named filter is read from the address, "" (all) when not there', () => {
            expect(renderFilters('/users?role=admin').result.current.list.filters).toEqual({ role: 'admin', status: '' });
        });

        test('choosing a filter goes back to page 1; choosing "all" leaves it out of the address', () => {
            const { result } = renderFilters('/users?page=3');

            act(() => result.current.list.setFilter('role', 'admin'));
            expect(result.current.location.search).toBe('?role=admin');

            act(() => result.current.list.setFilter('role', ''));
            expect(result.current.location.search).toBe('');
        });

        test('setFilters changes several at once ("Clear filters"), back to page 1', () => {
            const { result } = renderFilters('/users?role=admin&status=active&page=2&search=ada');

            act(() => result.current.list.setFilters({ role: '', status: '' }));

            expect(result.current.location.search).toBe('?search=ada');
            expect(result.current.list.filters).toEqual({ role: '', status: '' });
        });

        // React Router hands each change the address of the last drawing: the second change started from the address
        // without the first (on iPhones a test choosing two filters lost the first one)
        test('two changes before the page draws again: both are kept', () => {
            const { result } = renderFilters();

            act(() => {
                result.current.list.setFilter('role', 'admin');
                result.current.list.setFilter('status', 'inactive');
            });

            expect(result.current.list.filters).toEqual({ role: 'admin', status: 'inactive' });
            expect(result.current.location.search).toBe('?role=admin&status=inactive');
        });
    });
});

describe('useSearchBox', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    // A list page's search box with its address, a filter, and the router's navigate (Back, links)
    const renderSearchBox = (url = '/users') => renderHook(() => {
        const list = useListParams({ filters: ['role'] });
        const [text, setText] = useSearchBox(list.search, list.setSearch);
        return { list, text, setText, location: useLocation(), navigate: useNavigate() };
    }, { wrapper: ({ children }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter> });
    const type = (result, text) => {
        act(() => result.current.setText(text));
        act(() => vi.advanceTimersByTime(300));
    };

    test('starts with the search in the address, and sends what is typed (trimmed) once typing pauses', () => {
        const { result } = renderSearchBox('/users?search=ada');
        expect(result.current.text).toBe('ada');

        act(() => result.current.setText('grace '));
        expect(result.current.location.search).toBe('?search=ada');
        act(() => vi.advanceTimersByTime(300));

        expect(result.current.location.search).toBe('?search=grace');
        expect(result.current.text).toBe('grace ');
    });

    // Search, filter, search again, Back: the box shows the earlier search and does not send its own text again
    test('Back shows the earlier search instead of sending the newer one again', () => {
        const { result } = renderSearchBox();
        type(result, 'ada');
        act(() => result.current.list.setFilter('role', 'admin'));
        type(result, 'grace');
        expect(result.current.location.search).toBe('?search=grace&role=admin');

        act(() => result.current.navigate(-1));
        act(() => vi.advanceTimersByTime(300));

        expect(result.current.location.search).toBe('?search=ada');
        expect(result.current.text).toBe('ada');
    });

    test('a link to another search shows it in the box and keeps it', () => {
        const { result } = renderSearchBox();
        type(result, 'ada');

        act(() => result.current.navigate('/users?search=linus'));
        act(() => vi.advanceTimersByTime(300));

        expect(result.current.location.search).toBe('?search=linus');
        expect(result.current.text).toBe('linus');
    });
});
