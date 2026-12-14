import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import AntdApp from 'antd/es/app';
import ConfigProvider from 'antd/es/config-provider';
import useTheme from '@/hooks/useTheme';
import { getAntdTheme } from './antdTheme';
import { UiTextsContext, mergeUiTexts } from './uiTexts';
import { registerFeedback, resetFeedback } from '../feedback/feedback';

// Gives toast() and confirm() Ant Design's context-aware versions, which follow the theme and direction,
// and the translated default button texts
const FeedbackBridge = ({ texts }) => {
    const { message, modal } = AntdApp.useApp();

    useLayoutEffect(() => {
        registerFeedback({ message, modal, texts });
        return resetFeedback;
    }, [message, modal, texts]);

    return null;
};

// People who asked their system for less motion (Android "Remove animations", iOS "Reduce Motion") get Ant Design
// without its animations. base.css switches transitions off for them, and Ant Design's popups (the lists of
// SearchSelect, menus, tooltips) move into place and measure themselves at once, or wait for their opening animation:
// with the old very short transitions they stayed off screen, so a tap opened a list nobody could see (a Galaxy S22).
// Without Ant Design's animations they are placed at once.
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const watchReducedMotion = (onChange) => {
    const query = window.matchMedia?.(REDUCED_MOTION);
    query?.addEventListener?.('change', onChange);
    return () => query?.removeEventListener?.('change', onChange);
};
const prefersReducedMotion = () => Boolean(window.matchMedia?.(REDUCED_MOTION)?.matches);

// Themes the Ant Design parts of ui/ from theme.css, for the current light or dark theme.
// direction: 'ltr' | 'rtl' (Ant Design mirrors its components; our own use logical CSS properties).
// texts: the ui components' own words, translated by the app (see uiTexts.js); missing ones stay English.
const UiProvider = ({ direction = 'ltr', texts, children }) => {
    const { theme } = useTheme();
    const reducedMotion = useSyncExternalStore(watchReducedMotion, prefersReducedMotion);
    const antdTheme = useMemo(() => getAntdTheme(theme, { reducedMotion }), [theme, reducedMotion]);
    const uiTexts = useMemo(() => mergeUiTexts(texts), [texts]);

    return (
        <ConfigProvider theme={antdTheme} direction={direction}>
            <AntdApp component={false}>
                <UiTextsContext.Provider value={uiTexts}>
                    <FeedbackBridge texts={uiTexts} />
                    {children}
                </UiTextsContext.Provider>
            </AntdApp>
        </ConfigProvider>
    );
};

export default UiProvider;
