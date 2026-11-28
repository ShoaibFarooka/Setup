import { useState } from 'react';
import { clearDraft, loadDraft, saveDraft } from '@/lib/drafts';

// [draft, setDraft, clear]: a form's values that survive a reload of the tab (lib/drafts.js). setDraft(next) or
// setDraft((current) => next) saves as it changes; clear() after submitting or "Start over" forgets it and starts again
// from empty. key: one per form ('order-wizard'); empty: the fresh values.
const useSessionDraft = (key, empty) => {
    const [draft, setState] = useState(() => loadDraft(key, empty));

    const setDraft = (next) => setState((current) => {
        const value = typeof next === 'function' ? next(current) : next;
        saveDraft(key, value);
        return value;
    });

    const clear = () => {
        clearDraft(key);
        setState(empty);
    };

    return [draft, setDraft, clear];
};

export default useSessionDraft;
