import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import message from 'antd/es/message';
import Modal from 'antd/es/modal';
import { server } from '../mocks/server';
import { session } from '@/lib/session';
import { DEFAULT_LANGUAGE, setCurrentLanguage } from '@/lib/i18n';

// Ant Design uses window.matchMedia (responsive layouts), which jsdom does not have
Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
    }),
});

// Pages and Ant Design's parts are lazy-loaded: the first test of a file waits for their code, which takes over the
// 1s default when all files run at once, and was seen over 5s on a busy machine (the pre-push hook while another
// install ran). Only the wait gets longer; every findBy still fails if the element never appears.
configure({ asyncUtilTimeout: 10000 });

// Ant Design's tables, tabs and menus watch their size with ResizeObserver, which jsdom does not have
globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

// A request no handler answers fails the test, so every API call in a test is intended
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

afterEach(() => {
    cleanup();
    // Ant Design's dialogs and messages live outside the rendered tree, so they are closed separately
    Modal.destroyAll();
    // Only when one is there: on an empty page, destroy() mounts the static toasts' own React root, whose work then
    // runs after the file has ended ("window is not defined" on a slow machine)
    if (document.querySelector('.ant-message')) {
        message.destroy();
    }
    // Closing animations never finish in jsdom, so closed dialogs would stay in the page for the next test
    document.querySelectorAll('.ant-modal-root').forEach((element) => element.remove());
    server.resetHandlers();
    // Each test starts like a fresh page load: no session, no remembered theme or language, English
    session.reset();
    localStorage.clear();
    setCurrentLanguage(DEFAULT_LANGUAGE);
    delete document.documentElement.dataset.theme;
    document.documentElement.classList.remove('theme-transition');
});

afterAll(async () => {
    server.close();
    // React runs the effects of its last commit (the cleanup's unmount, Ant Design's dialogs and toasts closing) in a
    // task of their own a moment later. Let it run while this file's page still exists: on a slow machine (CI) it
    // otherwise runs after jsdom is gone and fails the whole run with "window is not defined", every test passed.
    await new Promise((resolve) => setTimeout(resolve, 50));
});
