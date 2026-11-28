import { act, renderHook } from '@testing-library/react';
import { clearAllDrafts, clearDraft, loadDraft, saveDraft } from '@/lib/drafts';
import useSessionDraft from '@/hooks/useSessionDraft';

const empty = { step: 0, name: '' };

describe('lib/drafts', () => {
    afterEach(() => sessionStorage.clear());

    test('a saved draft comes back after a reload; a missing or broken one is the empty one', () => {
        saveDraft('order', { step: 2, name: 'Ada' });

        expect(loadDraft('order', empty)).toEqual({ step: 2, name: 'Ada' });
        expect(loadDraft('other', empty)).toBe(empty);
        sessionStorage.setItem('draft:broken', '{not json');
        expect(loadDraft('broken', empty)).toBe(empty);
    });

    test('a draft saved before a field existed gets it from the empty values', () => {
        saveDraft('order', { step: 1 });

        expect(loadDraft('order', empty)).toEqual({ step: 1, name: '' });
    });

    test('clearDraft forgets one; clearAllDrafts every draft, nothing else in the tab', () => {
        saveDraft('order', { step: 1 });
        saveDraft('profile', { step: 2 });
        sessionStorage.setItem('other-setting', 'kept');

        clearDraft('order');
        expect(sessionStorage.getItem('draft:order')).toBeNull();
        clearAllDrafts();

        expect(Object.keys(sessionStorage)).toEqual(['other-setting']);
    });

    test('blocked storage: the form still works, nothing is remembered', () => {
        const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('QuotaExceededError');
        });
        const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('SecurityError');
        });

        expect(() => saveDraft('order', { step: 1 })).not.toThrow();
        expect(loadDraft('order', empty)).toBe(empty);
        setItem.mockRestore();
        getItem.mockRestore();
    });
});

describe('useSessionDraft', () => {
    afterEach(() => sessionStorage.clear());

    test('starts from what the tab remembers, saves each change, and clear() starts again', () => {
        saveDraft('order', { step: 1, name: 'Ada' });
        const { result } = renderHook(() => useSessionDraft('order', empty));
        expect(result.current[0]).toEqual({ step: 1, name: 'Ada' });

        act(() => result.current[1]((draft) => ({ ...draft, step: 2 })));
        expect(result.current[0]).toEqual({ step: 2, name: 'Ada' });
        expect(loadDraft('order', empty)).toEqual({ step: 2, name: 'Ada' });

        act(() => result.current[2]());
        expect(result.current[0]).toEqual(empty);
        expect(sessionStorage.getItem('draft:order')).toBeNull();
    });
});
