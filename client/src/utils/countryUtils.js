import { COUNTRY_CODES } from '@/constants/countries';

const displayNames = {};

// countryName('PK', 'ar') -> 'باكستان', from the browser's own translations; an unknown code is shown as it is
export const countryName = (code, language = 'en') => {
    if (!code) {
        return '';
    }
    displayNames[language] ??= new Intl.DisplayNames([language], { type: 'region', fallback: 'code' });
    return displayNames[language].of(code);
};

const optionLists = {};

// Every country for a SearchSelect, sorted by name in the language ([{ value: 'PK', label: 'Pakistan' }, ...])
export const countryOptions = (language = 'en') => {
    optionLists[language] ??= COUNTRY_CODES
        .map((code) => ({ value: code, label: countryName(code, language) }))
        .sort((a, b) => a.label.localeCompare(b.label, language));
    return optionLists[language];
};
