import { lazy, Suspense } from 'react';
import clsx from 'clsx';
import styles from './SearchSelect.module.css';
import inputStyles from '../Input/Input.module.css';
import { useUiTexts } from '../UiProvider/uiTexts';

// Ant Design's select downloads the first time one is shown, not with the first page (README "Performance")
const AntdSelect = lazy(() => import('antd/es/select'));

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
    ...rest
}) => {
    const texts = useUiTexts();

    return (
    // Until its code has loaded: a disabled box of the same size, marked busy (tests and screenshots wait for it)
        <Suspense fallback={<input id={id} className={clsx(inputStyles.control, inputStyles.md, className)} placeholder={placeholder} disabled aria-busy="true" />}>
            <AntdSelect
                id={id}
                className={clsx(styles.select, className)}
                mode={multiple ? 'multiple' : undefined}
                // Ant Design 6 takes its search settings here: from the server (no filtering here), or by label
                showSearch={onSearch ? { filterOption: false, onSearch } : { optionFilterProp: 'label' }}
                options={options}
                value={value === '' ? undefined : value}
                onChange={(next) => onChange?.(next ?? (multiple ? [] : ''))}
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
