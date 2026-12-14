// Every page of the app, for the checks that visit them all (a11y.spec.js, layout.spec.js, visual.spec.js). name: the
// test's name; loggedIn and account: who is logged in (the user account when not given); waitFor: text that shows its
// data has loaded (one, or several for a page whose parts load separately); fullPage: its screenshot shows the whole
// page, not only the first screen. A new page goes here.
export const PAGES = [
    { name: 'login', path: '/login', heading: 'Log into your Account', loggedIn: false },
    { name: 'forgot-password', path: '/forgot-password', heading: 'Reset your password', loggedIn: false },
    // Any token shows the form; it is only checked when the form is sent
    { name: 'reset-password', path: `/reset-password?token=${'a'.repeat(64)}`, heading: 'Set a new password', loggedIn: false },
    { name: '404', path: '/this-page-does-not-exist', heading: 'Page not found', loggedIn: false },
    { name: 'dashboard', path: '/dashboard', heading: 'Dashboard', loggedIn: true },
    { name: 'profile', path: '/profile', heading: 'Profile', loggedIn: true },
    // The sample users only: flow tests add and remove accounts meanwhile
    { name: 'users', path: '/users?search=sample', heading: 'Users', loggedIn: true, account: 'admin', waitFor: 'Showing 20 / 23 (Page 1 of 2)' },
    // Every ui component (only in the E2E build): waits for the parts that load on first use (select, table)
    { name: 'ui-kit', path: '/ui-kit', heading: 'UI kit', loggedIn: false, waitFor: ['Saudi Arabia', 'Grace Hopper', 'First tab'], fullPage: true },
];
