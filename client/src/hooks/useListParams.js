import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

// The page, search and sort of a list page, kept in the URL (?page=2&search=ada&sort=name): reloading, the back
// button and sharing a link all show the same list. Changing the search or the sort goes back to page 1.
// Values that equal the default are left out of the URL, so a fresh list has a clean address.
// filters: the names of the list's own filters (['status', 'role']); each is '' (all) until chosen, and choosing one
// goes back to page 1, like a new search.
const useListParams = ({ defaultSort = '', filters: filterNames = [] } = {}) => {
    const [searchParams, setSearchParams] = useSearchParams();
    // The address of the last change, until the page has drawn it: React Router hands each change the address of
    // the last drawing, so a second change before the next one (two filters in the same instant) lost the first
    const pendingRef = useRef(null);

    useEffect(() => {
        pendingRef.current = null;
    }, [searchParams]);

    const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);
    const search = searchParams.get('search') ?? '';
    const sort = searchParams.get('sort') || defaultSort;
    const filters = Object.fromEntries(filterNames.map((name) => [name, searchParams.get(name) ?? '']));

    // replace: no new browser history entry (typing a search would otherwise add one per pause)
    const update = (changes, { replace = false } = {}) => {
        setSearchParams((current) => {
            const next = new URLSearchParams(pendingRef.current ?? current);
            Object.entries(changes).forEach(([key, value]) => {
                const isDefault = value === '' || value === null || value === undefined || (key === 'page' && value === 1) || (key === 'sort' && value === defaultSort);
                if (isDefault) {
                    next.delete(key);
                } else {
                    next.set(key, String(value));
                }
            });
            pendingRef.current = next;
            return next;
        }, { replace });
    };

    // Page, sort and filter changes are history steps (the back button returns to the previous page); search is not
    return {
        page,
        search,
        sort,
        filters,
        setFilter: (name, value) => update({ [name]: value, page: 1 }),
        // Several at once ("Clear filters"): one change of the address
        setFilters: (changes) => update({ ...changes, page: 1 }),
        setPage: (value) => update({ page: value }),
        setSearch: (value) => update({ search: value, page: 1 }, { replace: true }),
        setSort: (value) => update({ sort: value, page: 1 }),
    };
};

export default useListParams;
