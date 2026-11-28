import fs from 'node:fs';
import path from 'node:path';

// Text colours of the theme against the backgrounds they are used on, in both themes, checked against WCAG AA
// (4.5:1 for normal text). axe in the E2E tests checks only what a page shows: a tone no page uses yet (a warning
// Badge) would fail at the first page that shows it. A new tone or background pairing goes into PAIRS.
// Read from disk: the tests run without CSS (vite.config.js test.css), so an import would be empty
const css = fs.readFileSync(path.join(__dirname, '../../../src/styles/theme.css'), 'utf8');

const block = (selector) => {
    const start = css.indexOf(`${selector} {`);
    return css.slice(start, css.indexOf('\n}', start));
};
const declarations = (text) => Object.fromEntries(
    [...text.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
);
const LIGHT = declarations(block(':root'));
const THEMES = { light: LIGHT, dark: { ...LIGHT, ...declarations(block(":root[data-theme='dark']")) } };

// A token's colour, following var(--other) references
const colour = (tokens, name) => {
    const value = tokens[name];
    const reference = /^var\((--[\w-]+)\)$/.exec(value);
    return reference ? colour(tokens, reference[1]) : value;
};
const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
};

const TONES = ['success', 'warning', 'danger', 'info', 'primary'];
const PAIRS = [
    // Badge, Alert and EmptyState: a tone's colour on its soft background, and on the page's surfaces
    ...TONES.flatMap((tone) => [
        [`--color-${tone}`, `--color-${tone}-soft`],
        [`--color-${tone}`, '--color-surface'],
        [`--color-${tone}`, '--color-bg'],
    ]),
    ['--color-text', '--color-surface'],
    ['--color-text', '--color-bg'],
    ['--color-text-muted', '--color-surface'],
    ['--color-text-muted', '--color-surface-muted'],
    ['--color-text-muted', '--color-bg'],
    ['--color-on-primary', '--color-primary'],
];

describe.each(Object.entries(THEMES))('theme colours (%s) meet WCAG AA', (_, tokens) => {
    test.each(PAIRS)('%s on %s', (text, background) => {
        expect(contrast(colour(tokens, text), colour(tokens, background))).toBeGreaterThanOrEqual(4.5);
    });
});
