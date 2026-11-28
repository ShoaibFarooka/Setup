// Drafts of long forms (a multi-step form), kept in this browser tab (sessionStorage) so a reload does not lose what was
// typed. Every draft is stored under PREFIX + its key, so all of them can be cleared at once: AuthProvider does it
// whenever nobody is logged in, since a draft can hold personal data and the next person at a shared computer must
// never see it. sessionStorage itself ends with the tab. When storage is unavailable (private mode, blocked), a draft
// lives only on the page.
const PREFIX = 'draft:';

export const loadDraft = (key, empty) => {
    try {
        const stored = JSON.parse(sessionStorage.getItem(PREFIX + key));
        return stored && typeof stored === 'object' ? { ...empty, ...stored } : empty;
    } catch {
        return empty;
    }
};

export const saveDraft = (key, draft) => {
    try {
        sessionStorage.setItem(PREFIX + key, JSON.stringify(draft));
    } catch {
        // Not remembered: the form still works on the page
    }
};

export const clearDraft = (key) => {
    try {
        sessionStorage.removeItem(PREFIX + key);
    } catch {
        // Nothing stored
    }
};

// Every draft of this tab (the session ended)
export const clearAllDrafts = () => {
    try {
        Object.keys(sessionStorage).filter((name) => name.startsWith(PREFIX)).forEach((name) => sessionStorage.removeItem(name));
    } catch {
        // Nothing stored
    }
};
