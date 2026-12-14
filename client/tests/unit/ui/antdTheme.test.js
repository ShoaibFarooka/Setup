import antdThemes from 'antd/es/theme';
import { getAntdTheme } from '@/components/ui/UiProvider/antdTheme';

const html = document.documentElement;

describe('Ant Design theme', () => {
    afterEach(() => html.removeAttribute('style'));

    test('takes its colours and sizes from the CSS variables, so theme.css is the only source', () => {
        html.style.setProperty('--color-primary', '#1F4D3A');
        html.style.setProperty('--color-surface', '#FFFFFF');
        html.style.setProperty('--radius-md', '8px');
        html.style.setProperty('--control-height-md', '40px');

        const { token } = getAntdTheme('light');

        expect(token).toMatchObject({ colorPrimary: '#1F4D3A', colorBgContainer: '#FFFFFF', borderRadius: 8, controlHeight: 40 });
    });

    test('variables that are not set are left to Ant Design\'s defaults', () => {
        const { token } = getAntdTheme('light');

        expect(token).not.toHaveProperty('colorPrimary');
        expect(token).not.toHaveProperty('borderRadius');
    });

    test('reduced motion turns Ant Design\'s animations off; otherwise they stay on', () => {
        expect(getAntdTheme('light', { reducedMotion: true }).token.motion).toBe(false);
        expect(getAntdTheme('light').token).not.toHaveProperty('motion');
    });

    test('the select looks like our inputs: their muted background and text size (rem turned into pixels)', () => {
        html.style.setProperty('--color-surface-muted', '#F1F3F9');
        html.style.setProperty('--font-size-md', '1rem');
        html.style.fontSize = '16px';

        expect(getAntdTheme('light').components.Select).toEqual({ selectorBg: '#F1F3F9', fontSize: 16 });

        html.style.setProperty('--font-size-md', '15px');
        expect(getAntdTheme('light').components.Select.fontSize).toBe(15);
    });

    // The select's placeholder is real text, which accessibility checks hold to the contrast of text
    test('the select\'s placeholder has the secondary text colour', () => {
        html.style.setProperty('--color-text-muted', '#5B6478');

        expect(getAntdTheme('light').components.Select).toEqual({ colorTextPlaceholder: '#5B6478' });
    });

    test('without those variables the select keeps Ant Design\'s look', () => {
        expect(getAntdTheme('light').components).toEqual({});
    });

    test('uses Ant Design\'s dark algorithm for the dark theme', () => {
        expect(getAntdTheme('dark').algorithm).toBe(antdThemes.darkAlgorithm);
        expect(getAntdTheme('light').algorithm).toBe(antdThemes.defaultAlgorithm);
    });
});
