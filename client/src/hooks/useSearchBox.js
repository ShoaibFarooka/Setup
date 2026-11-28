import { useEffect, useState } from 'react';
import useDebouncedValue from './useDebouncedValue';

// A list page's search box: const [text, setText] = useSearchBox(search, setSearch), with search and setSearch from
// useListParams. What is typed goes to the address (trimmed) once typing pauses, so one request per word, not per
// letter. When the address changes by itself (Back, a link to another search), the box shows that search instead of
// sending its own text again, which would undo the step back.
const useSearchBox = (search, setSearch) => {
    const [text, setText] = useState(search);
    const [shown, setShown] = useState(search);
    const typed = useDebouncedValue(text.trim());

    // The address's search changed. Not to what was typed: it came from elsewhere, and the box follows it (state
    // adjusted while rendering, React's pattern for following a value)
    if (search !== shown) {
        setShown(search);
        if (search !== typed) {
            setText(search);
        }
    }

    // Typing has paused (the debounced text is the text) on something the address does not have yet
    useEffect(() => {
        if (typed === text.trim() && typed !== search) {
            setSearch(typed);
        }
    }, [typed, text, search, setSearch]);

    return [text, setText];
};

export default useSearchBox;
