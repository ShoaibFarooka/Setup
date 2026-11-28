import { createContext, useContext } from 'react';

// The words the ui components say themselves (labels for screen readers, default button texts, the pagination
// summary) and how they write numbers. The ui kit knows nothing about the app's languages: the app passes these, translated, to
// <UiProvider texts={...}>; without it (tests, another app) the English defaults below apply.
export const DEFAULT_UI_TEXTS = {
    loading: 'Loading',
    confirm: 'Confirm',
    cancel: 'Cancel',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    emptyTable: 'Nothing here yet',
    // SearchSelect: typed text that matches no choice
    noOptions: 'Nothing found',
    // ImageInput
    chooseImage: 'Choose image',
    changeImage: 'Change image',
    removeImage: 'Remove image',
    // Numbers and dates the components show (page buttons, figures, chart days), in the language's digits and words
    formatNumber: (number) => String(number),
    formatDate: (value, options) => new Intl.DateTimeFormat(undefined, options).format(new Date(value)),
    // StatTile: the change from the last period, in words
    stat: {
        up: (percent) => `Up ${percent}% from last month`,
        down: (percent) => `Down ${percent}% from last month`,
        same: 'Same as last month',
        newOnes: 'New this month',
        none: 'None yet',
    },
    // DailyChart
    chart: { show: 'Show per day', today: 'Today', day: 'Day', table: 'Figures per day' },
    pagination: {
        label: 'Pagination',
        previous: 'Previous page',
        next: 'Next page',
        page: (page) => `Page ${page}`,
        summary: ({ count, total, page, pages }) => `Showing ${count} / ${total} (Page ${page} of ${pages})`,
    },
};

// Partial texts on top of the defaults (one level deep, for the groups)
export const mergeUiTexts = (texts = {}) => ({
    ...DEFAULT_UI_TEXTS,
    ...texts,
    pagination: { ...DEFAULT_UI_TEXTS.pagination, ...texts.pagination },
    stat: { ...DEFAULT_UI_TEXTS.stat, ...texts.stat },
    chart: { ...DEFAULT_UI_TEXTS.chart, ...texts.chart },
});

export const UiTextsContext = createContext(DEFAULT_UI_TEXTS);

export const useUiTexts = () => useContext(UiTextsContext);
