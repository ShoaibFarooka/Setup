# Web App Boilerplate

A full-stack starting point for web apps: an **Express 5 + MongoDB API** and a **React 19 + Vite client**, wired together and tested end to end.

**What you get**

- **Auth:** login by email or username, short-lived access tokens kept in memory, rotating refresh tokens in httpOnly cookies, sessions per device, "log out everywhere", forgot / reset password by email, roles (`admin`, `user`).
- **Server:** one response shape for every request, validation on every route, paginated lists, file uploads, emails and PDFs from Handlebars templates, structured logs with request ids, rate limits, CORS, no-store caching, graceful shutdown.
- **Client:** TanStack Query data layer, protected routes by role, paginated and searchable lists kept in the URL, an own UI kit (Ant Design only for complex parts), light / dark / system theme, English and Arabic (right to left) with a language switch, responsive layout, accessible by default.
- **Tests:** unit and integration tests on both sides, plus Playwright end-to-end tests against the real API (user flows, accessibility checks, visual screenshots in both themes on desktop and phone).
- **Docs for people and AI agents:** a `README.md` and a `CLAUDE.md` in each part.

## Two versions: pick one per project

The repository keeps two versions of the boilerplate on purpose, as two long-lived branches. A new project starts from one of them:

| Branch | Version | Start from it when |
|---|---|---|
| `main` | English only | the app needs one language |
| `i18n` | English and Arabic (right to left), with a language switch and the server answering in the chosen language; more languages can be added | the app needs more than one language |

The commands to start a project from one of them are in "Starting a new project" below.

The multilingual branch is `main` plus the language work: everything else is developed on `main` and merged into it, so both stay at the same level. The language branch is never merged into `main`. The rules for keeping them in step are in [`CLAUDE.md`](CLAUDE.md) ("Branches"). They are for this repository only: a project has just the version it picked, and replaces them with its own (step 2 below).

## Structure

| Folder | What | Details |
|---|---|---|
| [`server/`](server/README.md) | Express 5 API with MongoDB (Mongoose 9), Jest tests | setup, environment variables, endpoints, auth, logging |
| [`client/`](client/README.md) | React 19 + Vite app, Vitest and Playwright tests | data flow, UI kit, theme, routes, testing |

The contract between them (response shape, auth endpoints, status codes) is in [`CLAUDE.md`](CLAUDE.md).

## Quick start

Requirements: **Node.js 22.12 or newer** for the server, 20.19 for the client (24 recommended, see `.nvmrc`: `nvm use`) and a **MongoDB** database (local or Atlas).

```bash
# 0. Once, in the repository root: installs the pre-commit hook (lints the files you commit)
npm install

# 1. Server: http://127.0.0.1:5000
cd server
npm install
cp .env.example .env      # fill in DB_URI, the two token secrets and the ADMIN_* account (EMAIL_* for "forgot password")
npm run seed              # creates the admin account
npm run dev

# 2. Client: http://localhost:5200 (in a second terminal)
cd client
npm install
cp .env.example .env      # VITE_BASE_URL=http://localhost:5000
npm run dev
```

Open http://localhost:5200 and log in with the admin account from `server/.env`. The server README explains each variable and how to generate the secrets.

## Tests

| Command | Runs | Needs |
|---|---|---|
| `npm test` (root) | both unit suites with coverage, as the pre-push hook (remembers what passed) | nothing |
| `cd server && npm test` | API unit and integration tests | nothing (in-memory MongoDB) |
| `cd client && npm test` | client unit and page tests (fake server) | nothing |
| `cd client && npm run e2e` | the real app in a real browser against the real API | `npx playwright install chromium webkit` once; starts its own API and database |

`npm run lint` in each part checks code and style. On every commit, a pre-commit hook (husky + lint-staged, set up by `npm install` in the root) lints and auto-fixes the staged files inside their own part, with that part's ESLint config (`server/.lintstagedrc.json`, `client/.lintstagedrc.json`); a commit with an error that cannot be fixed automatically stops, so it can be fixed first. Before every push, a pre-push hook runs both unit suites with their coverage thresholds (90% statements, functions and lines, 85% branches; about 3 minutes); a failing test or a drop below the thresholds stops the push. `npm test` in the root runs the same check and remembers, per part, that this exact code passed: the next push of it skips the 3 minutes, and a push that changes one part runs only that part's suite (`scripts/unit-tests.js`). The hook tests the code being pushed, not the checked-out code: pushing another branch (`git push origin main` while on `i18n`) runs its suites in a temporary git worktree of that commit. The end-to-end tests are not in the hook (too slow): run `cd client && npm run e2e` before pushing changes to shared parts (see "Testing levels" in `CLAUDE.md`).

### CI

`.github/workflows/ci.yml` runs on GitHub after every push to `main` or `i18n` and on every pull request (a change to `.md` files only does not start it; a newer push to the same branch replaces a run still going). It needs no secrets.

| Job | Runs | About |
|---|---|---|
| `server` | `npm ci`, lint, unit tests with coverage | 3 min |
| `client` | `npm ci`, lint (ESLint and Stylelint), unit tests with coverage, build, first page under 250 KB of JavaScript | 3 min |
| `e2e` (after both pass) | the full `npm run e2e` against the real API, **except the screenshot comparisons** (`E2E_VISUAL=off`): the approved screenshots are Windows ones and Linux draws text differently. They stay a local check before pushing. | 8 min |

- **A failed run:** the run's page on GitHub ("Actions") names the step; the coverage report or the Playwright report (with traces and failure screenshots) is attached to the run as a download for 7 days.
- **Caches:** npm packages, the in-memory MongoDB binary, Puppeteer's Chrome and Playwright's browser, renewed when a `package-lock.json` changes.
- **Requiring it before merging:** on GitHub, Settings → Branches → a rule for `main` with "Require status checks to pass" (`server`, `client`, `e2e`). That only matters with pull requests; a direct push is checked after the fact, and the pre-push hook is what stops it beforehand.
- **Deploying** is not part of it yet; it will be a job after these, on `main` only.

The full check (both suites, the build and the E2E run with two browsers, its own API and database) fills a 4-core machine. On a small one, stop the dev servers before it, or restart one whose CPU use stays high while nothing changes.

## Starting a new project from it

1. **Pick the version** (above) and make it the project's own repository, on its own `main`. After a plain `git clone`, `origin` is still this Setup repository: a `git push` from the project would send project work here. Choose one of two ways:

   **a) Detach** (the usual way): the project starts with a fresh history and never pulls from the Setup again.

   ```bash
   git clone -b main https://github.com/ShoaibFarooka/Setup.git my-app   # or -b i18n for multilingual
   cd my-app
   rm -rf .git                                   # forget the Setup's history and remote
   git init -b main
   git add . && git commit -m "Start from the Setup (main)"
   git remote add origin <the project's repository URL>
   git push -u origin main
   ```

   **b) Keep pulling Setup fixes** (for a young project, while the Setup is still being improved): the Setup stays as a second remote named `setup`, which can be pulled from but never pushed to.

   ```bash
   git clone -b i18n https://github.com/ShoaibFarooka/Setup.git my-app   # or -b main
   cd my-app
   git remote rename origin setup
   git remote set-url --push setup no-push       # any push to the Setup now fails
   git branch -M main                            # the project's branch is main, whatever was cloned
   git remote add origin <the project's repository URL>
   git push -u origin main

   git pull setup i18n                           # later: take the Setup's fixes (the branch that was cloned)
   ```

   When the project no longer needs Setup fixes, `git remote remove setup` detaches it. Either way, **nothing is ever pushed from a project to the Setup**.

2. **Make the rules the project's own:** in the root `CLAUDE.md`, replace the section "Branches (two versions, on purpose)" (it describes how the Setup keeps its two versions in step, which is wrong for a project) with:

   ```markdown
   ## Branches

   One long-lived branch, `main`, always working. Larger changes go on a short branch (`feature/<name>`, `fix/<name>`) that is merged into `main` when its tests pass. Push only to this project's `origin`, never to the Setup.
   ```

   With way (b), add: "Setup fixes come in with `git pull setup <branch>`; in a conflict, keep the project's change and add the Setup's fix to it." In this README, delete "Two versions" and this section ("Starting a new project"), and in "For AI agents" drop "it starts with which branch a change belongs to". In `.github/workflows/ci.yml`, change `branches: [main, i18n]` to `branches: [main]`.
3. **Rename and rebrand:** `APP_NAME` in `client/src/constants/appConstants.js`, the `<title>` in `client/index.html`, the brand colours at the top of `client/src/styles/theme.css`, the icons in `client/public/`, the logo of emails and PDFs (`server/static/images/logo.png`, `appName` in `server/src/configs/app.config.js`). Then the places that still say "boilerplate": the title and introduction of this `README.md`, of `server/README.md` and of `client/README.md`, the first line of the root `CLAUDE.md`, and the `name` in all three `package.json` files (root `boilerplate`, `server/` `boilerplate-server`, `client/` `boilerplate-client`); `npm install` in each of those folders updates the matching `package-lock.json`. The new name and logo letter appear on nearly every page, so afterwards run `cd client && npm run e2e:update` and **look at every screenshot** (tests that check the name read `APP_NAME`, so they follow on their own).
4. **First run:** `npm install` in the root installs the git hooks (a fresh clone has none until then; the pre-push hook checks before every push, CI on GitHub after it), then the "Quick start" above. The committed screenshots are Windows ones (`-win32`): on macOS or Linux the first `cd client && npm run e2e` fails every visual test, so run `npm run e2e:update` once and **look at every new screenshot** before committing them (client README, "Screenshots").
5. **Replace the example content:** the dashboard's cards show how a page loads data in sections (README "Loading data" in `client/`); the profile page and the admin "Users" page are working examples. The recipes (server and client READMEs, "Lists and pagination" / "Lists with pagination") and the generic pieces' own tests do not depend on them, so they can go early. **Removing the admin Users list** touches:
   - **Client:** `pages/users/`, `hooks/useUsers.js`, `useSaveUser.js`, `useUserStatus.js`, `useDeleteUser.js`, `userService.list` / `create` / `update` / `setStatus` / `remove`, `userSchema` in `validations/userValidations.js`, `MANAGES` / `canManage` in `constants/appConstants.js` (keep them if accounts stay manageable), `queryKeys.users.list`, its route in `router/RouteConfig.jsx` and entry in `constants/menuItems.jsx` (and `assets/icons/users_icon.svg`), the dashboard's "Newest users" card (`pages/dashboard/Dashboard/components/NewestUsers/`, its use in `Dashboard.jsx`); tests: `tests/integration/users.test.jsx` and `usersManage.test.jsx`, the "Newest users" tests in `tests/integration/dashboard.test.jsx`, the `/api/users` handlers in `tests/mocks/handlers.js`, `e2e/users.spec.js`, the `users` entries and the new user dialog test in `e2e/a11y.spec.js` and `e2e/visual.spec.js`, and the `users-*` screenshots. `components/RowActions`, `utils/confirmDelete.js` and the `styles/listPage` / `recordForm` modules are generic: keep them for your own lists.
   - **Server:** the `/` and `/:id` routes in `user.routes.js` (keep `/me`), `listUsers`, `createUser`, `updateUser`, `setUserStatus` and `deleteUser` in the controller, `listUsers` and the account functions (`createAccount` ... `deleteAccount`, `MANAGES`) in the service, `listUsers` and `deleteUserById` in the repository, `listUsersQuery`, `createUserSchema` and `updateUserSchema` in `user.validation.js`, the `role` and `active` indexes, the `createdAt` and `name` indexes in `user.model.js` (only if nothing else sorts by them), `tests/integration/users-list.test.js`, `users-admin.test.js` and `tests/unit/services/user-accounts.service.test.js`, and the 23 sample users in `scripts/e2e-server.js`.
   - **Texts:** the page's keys in `client/src/locales/en.json` and `ar.json` (`users.*`; the parity test fails if only one side goes; `records.*` is generic, keep it), and on the server `users.listFetched` and the account messages (`users.created` ... `users.inUse`) in `server/src/locales/en.json` and `ar.json` (keep `auth.accountDeactivated` if accounts can still be deactivated).
   - **Rules:** the `GET /api/users` and account lines in the root `CLAUDE.md` auth contract, and the mentions of the example in both READMEs' list sections.
6. **Add features** the way the examples do it: "Edit profile" (a form) and the admin "Users" page (a paginated, searchable list) go through every layer (server route, validation, service, client hook, page, tests). Both READMEs have an "Adding a new feature" section.

## For AI agents

Read [`CLAUDE.md`](CLAUDE.md) first (it starts with which branch a change belongs to), then the `CLAUDE.md` of the part you change. They hold the rules, the contract and what "done" means (including running the end-to-end tests and looking at the screenshots).

The Claude Code setup is committed in `.claude/` and comes with every project made from the Setup: `settings.json` (what is refused or asked first), `hooks/` (checks before and after shell commands: no skipped git hooks or force pushes, no Claude author lines, no reading the server's secrets file, a list of new or changed screenshots after an update; tested in `server/tests/unit/claude-hooks.test.js`) and `skills/` (step-by-step recipes: testing levels, releases, a new feature, a list page, screenshots, an environment variable). Root `CLAUDE.md`, "Where the rules are", explains them and how they grow. A project adds its own checks in `.claude/hooks/checks/project/` and its own skills next to the generic ones, and leaves the Setup's files as they are, so later Setup fixes merge cleanly. Personal settings go in `.claude/settings.local.json` (ignored by git).
