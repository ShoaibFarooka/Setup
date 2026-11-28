// The only place that reads import.meta.env: everything else imports appConfig
const apiUrl = import.meta.env.VITE_BASE_URL;

if (!apiUrl) {
    throw new Error('VITE_BASE_URL is not set: copy client/.env.example to client/.env and set the server address');
}

export const appConfig = {
    // The server's address, e.g. http://localhost:5000
    apiUrl,
};

// VITE_UI_KIT (the E2E build's UI kit page) is read in router/RouteConfig.jsx itself: a build-time switch that must
// remove code, which the bundler can only do when it sees the check where the code is (client CLAUDE.md, "Config")
