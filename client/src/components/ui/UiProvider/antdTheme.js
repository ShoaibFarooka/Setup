import antdThemes from 'antd/es/theme';

// Ant Design takes colours as JS values, not CSS variables, so its theme is read from theme.css at runtime:
// theme.css stays the only place colours are defined. Called again whenever the theme changes.
const TOKEN_VARIABLES = {
    colorPrimary: '--color-primary',
    colorSuccess: '--color-success',
    colorWarning: '--color-warning',
    colorError: '--color-danger',
    colorInfo: '--color-info',
    colorText: '--color-text',
    colorTextSecondary: '--color-text-muted',
    colorTextPlaceholder: '--color-text-subtle',
    colorBgLayout: '--color-bg',
    colorBgContainer: '--color-surface',
    colorBgElevated: '--color-surface-raised',
    colorBgMask: '--color-overlay',
    colorBorder: '--color-border',
    colorBorderSecondary: '--color-border',
    // Text on solid buttons: white on the light theme's dark colours, dark on the dark theme's bright ones
    colorTextLightSolid: '--color-on-primary',
    fontFamily: '--font-family',
};

const NUMBER_VARIABLES = {
    borderRadius: '--radius-md',
    controlHeight: '--control-height-md',
};

// reducedMotion: Ant Design without animations (UiProvider explains why)
export const getAntdTheme = (theme, { reducedMotion = false } = {}) => {
    const styles = getComputedStyle(document.documentElement);
    const read = (variable) => styles.getPropertyValue(variable).trim();
    const token = {};

    Object.entries(TOKEN_VARIABLES).forEach(([key, variable]) => {
        const value = read(variable);
        if (value) {
            token[key] = value;
        }
    });
    Object.entries(NUMBER_VARIABLES).forEach(([key, variable]) => {
        const value = parseFloat(read(variable));
        if (!Number.isNaN(value)) {
            token[key] = value;
        }
    });

    // The select (ui/SearchSelect) looks like our own inputs (ui/Input): their muted background and text size. Its
    // placeholder is real text (an input's is not), so accessibility checks hold it to text contrast on that
    // background: the secondary text colour, not the paler placeholder one
    const components = {};
    const muted = read('--color-surface-muted');
    const placeholder = read('--color-text-muted');
    // Ant Design wants pixels; the token is in rem (relative to the page's root font size)
    const size = read('--font-size-md');
    const fontSize = size.endsWith('rem') ? parseFloat(size) * parseFloat(styles.fontSize || '16') : parseFloat(size);
    if (muted || placeholder || !Number.isNaN(fontSize)) {
        components.Select = {
            ...(muted && { selectorBg: muted }),
            ...(placeholder && { colorTextPlaceholder: placeholder }),
            ...(!Number.isNaN(fontSize) && { fontSize }),
        };
    }

    if (reducedMotion) {
        token.motion = false;
    }

    return {
        algorithm: theme === 'dark' ? antdThemes.darkAlgorithm : antdThemes.defaultAlgorithm,
        token,
        components,
    };
};
