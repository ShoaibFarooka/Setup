import { useEffect, useRef, useState } from 'react';

// [ref, width]: the width of the element the ref is on, kept up to date as it resizes (a chart draws to it, so its
// text keeps its size on every screen). fallback: the width before it is measured, or where nothing measures
// (tests: no ResizeObserver).
const useElementWidth = (fallback) => {
    const ref = useRef(null);
    const [width, setWidth] = useState(fallback);

    useEffect(() => {
        const element = ref.current;
        if (!element || typeof ResizeObserver === 'undefined') {
            return undefined;
        }
        const observer = new ResizeObserver(([entry]) => {
            const next = Math.round(entry.contentRect.width);
            if (next > 0) {
                setWidth(next);
            }
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return [ref, width];
};

export default useElementWidth;
