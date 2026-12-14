import { lazy, Suspense, useEffect, useRef } from 'react';
import clsx from 'clsx';
import styles from './SearchSelect.module.css';
import inputStyles from '../Input/Input.module.css';
import { useUiTexts } from '../UiProvider/uiTexts';

// Ant Design's select downloads the first time one is shown, not with the first page (README "Performance")
const AntdSelect = lazy(() => import('antd/es/select'));

// On a touch screen, opening the list also opens the keyboard (the list has a search box). The list opens below the
// field, and on a phone the keyboard covers the lower half of the screen: a field in the middle of the screen had its
// list behind the keyboard (or, with no room below, opened upward over the field's own label). So the field first
// moves to the top of the screen (below the app's top bar: scroll-padding in base.css), which leaves the space
// below it for the list.
const isTouchScreen = () => typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

// The list's height on touch screens (Ant Design's own: 256px). With the keyboard open, a small phone (an iPhone SE)
// has about 240px under a field at the top of the screen: a taller list was pushed up over its own field.
const TOUCH_LIST_HEIGHT = 200;

// A short page cannot scroll its field to the top: while the list is open, the page gets just the room it lacks at
// its end (removed when the list closes)
const moveToTop = (element) => {
    const root = document.documentElement;
    const topBar = parseFloat(getComputedStyle(root).scrollPaddingBlockStart) || 0;
    const needed = element.getBoundingClientRect().top - topBar;
    const available = root.scrollHeight - window.innerHeight - window.scrollY;
    if (needed > available) {
        document.body.style.paddingBlockEnd = `${Math.ceil(needed - available)}px`;
    }
    element.scrollIntoView?.({ block: 'start' });
};

// A dropdown you can type in to find a choice: long lists (countries) and choices loaded from the server.
// Inside a FormField like any control (it gets the field's id, invalid and aria-describedby).
// options: [{ value, label }]; value: one value ('' = none), or an array with multiple; onChange(value or values).
// onSearch(text): the options come from the server for that text (the list is then not filtered here); loading
// shows it is fetching. Its words ("Nothing found", "Loading") come from UiProvider texts; notFoundText and
// loadingText override them. For a short list without typing, use Select.
const SearchSelect = ({
    options = [],
    value,
    onChange,
    multiple = false,
    onSearch,
    loading = false,
    placeholder,
    invalid = false,
    disabled = false,
    notFoundText,
    loadingText,
    id,
    className,
    onOpenChange,
    ...rest
}) => {
    const texts = useUiTexts();
    const selectRef = useRef(null);

    // The room a short page got for the open list goes with it, also when the field disappears while open
    useEffect(() => () => {
        document.body.style.paddingBlockEnd = '';
    }, []);

    const handleOpenChange = (open) => {
        const element = selectRef.current?.nativeElement;
        if (open && element && isTouchScreen()) {
            moveToTop(element);
        } else if (!open) {
            document.body.style.paddingBlockEnd = '';
        }
        onOpenChange?.(open);
    };

    return (
        // Until its code has loaded: a disabled box of the same size, marked busy (tests and screenshots wait for it)
        <Suspense fallback={<input id={id} className={clsx(inputStyles.control, inputStyles.md, className)} placeholder={placeholder} disabled aria-busy="true" />}>
            <AntdSelect
                ref={selectRef}
                id={id}
                className={clsx(styles.select, className)}
                mode={multiple ? 'multiple' : undefined}
                // Ant Design 6 takes its search settings here: from the server (no filtering here), or by label
                showSearch={onSearch ? { filterOption: false, onSearch } : { optionFilterProp: 'label' }}
                options={options}
                value={value === '' ? undefined : value}
                onChange={(next) => onChange?.(next ?? (multiple ? [] : ''))}
                onOpenChange={handleOpenChange}
                listHeight={isTouchScreen() ? TOUCH_LIST_HEIGHT : undefined}
                loading={loading}
                placeholder={placeholder}
                status={invalid ? 'error' : undefined}
                disabled={disabled}
                allowClear={multiple}
                notFoundContent={loading ? (loadingText ?? texts.loading) : (notFoundText ?? texts.noOptions)}
                aria-invalid={invalid || undefined}
                {...rest}
            />
        </Suspense>
    );
};

export default SearchSelect;
