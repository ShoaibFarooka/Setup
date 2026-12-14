# Project: instructions for AI agents

Web app boilerplate with two parts, each with its own `CLAUDE.md` and `README.md`:

- `server/`: Express 5 + MongoDB API (Jest tests)
- `client/`: React 19 + Vite app (Vitest tests, Playwright end-to-end tests)

Work inside the part you change, and follow its `CLAUDE.md`. This file holds the **contract between them**: change it on both sides together, with tests on both sides.

## Where the rules are

Read them in this order; a later file adds detail, it never silently overrides an earlier one:

1. This file: working rules, branches, approvals, testing levels, the contract between server and client, end-to-end tests.
2. `server/CLAUDE.md` or `client/CLAUDE.md` for the part you change, then the matching `README.md` section for details.
3. A skill in `.claude/skills/` when the task is one it covers (below): the steps, in order. It follows these files and points to the READMEs; it never replaces a rule.

**Enforced, not only written** (`.claude/`, committed). The rules that must never be broken are also checked by Claude Code itself; a refusal names its rule, so follow it instead of working around it:

- `settings.json`: the file tools may not read or edit the server's secrets file; `git push`, installing or removing packages, and editing a `package.json`, a `CLAUDE.md`, `.claude/` or the security files (`app.config.js`, `app.js`, auth and rate-limit middleware) ask first. Paths start with `/` (the project root); `/**/` matches in every folder.
- `hooks/run.js` runs the checks in `hooks/checks/` before and after shell commands: `git.js` (no skipped git hooks, no force push, no Claude author lines), `env-files.js` (no shell reads of the secrets file), `screenshots.js` (lists the new or changed screenshots after an update). A project's own checks go in `hooks/checks/project/`. Each check is tested in `server/tests/unit/claude-hooks.test.js`.
- `skills/`: `testing-level`, `release` (projects only), `new-feature`, `list-page`, `screenshots`, `new-env-variable`. Skills are found one folder deep, so a project-only one says so in its description. A new recipe becomes a skill when the same task comes back; the `CLAUDE.md` keeps the rule and points to it.
- Settings of your own go in `.claude/settings.local.json` (ignored by git).

### Growing the Claude setup

So the rules stay true and tidy as a project grows. Claude **suggests** a new or changed rule, skill or check when one of the triggers below happens, and adds it only when the user agrees (`.claude/` and `CLAUDE.md` edits ask first):

1. **A piece and its rule travel together.** Adding a piece (a component, helper, endpoint pattern, test helper) adds its rule to the part's `CLAUDE.md` and updates every skill that should use it, in the same change; removing or renaming one removes or renames its rule and skill lines. A rule or skill never names something that does not exist.
2. **A skill** is for a task of several steps that comes back (the second time it is done, or a README recipe followed again), not a one-off: a kebab-case name, a description starting "Use when ...", numbered steps that point to the README instead of copying it. A project-only skill says so in its description.
3. **A hook check or setting** is for a "never" rule that was broken or nearly broken and can be checked from the command or the file path: a new file in `hooks/checks/` (in a project: `hooks/checks/project/`) with tests for what it refuses and for harmless commands it must allow, and a message naming its rule. A check that looks for words in a command matches the command itself (a git command where a command starts, a file as a path), not a note or script that only mentions them. A refusal of harmless work is fixed at once. Rules that need judgment stay written.
4. **Change before adding:** one rule, one place; a new detail updates the existing rule, skill or check. A `CLAUDE.md` over about 150-200 lines moves recipes into skills and rules for certain paths into `.claude/rules/` files.
5. **The Setup's files stay as they came:** in a project, the generic parts (`hooks/checks/*.js` outside `project/`, the generic skills) are not edited, so updates from the Setup merge cleanly; a change the project needs goes into a project file (`hooks/checks/project/`, a project-only skill). A piece the Setup takes from a project comes with its tests and its rule, into both branches.
6. **At the end of each phase:** check that the skills still match the code (the names they mention exist, the steps still work), and list the suggested setup changes in the phase report, together, for the user to approve or skip; small fixes found mid-task wait for that list unless the task needs them.

## Working rules

- **Commits and pushes only on the user's word.** Finish the work, show what changed, and wait for an explicit "commit" / "push" for that change; an earlier approval does not cover later changes.
- **Claude is never an author or collaborator:** no `Co-Authored-By: Claude` lines in commits, no "Generated with Claude Code" lines in pull requests.
- **Scope:** do only what is asked. No extra scripts, tooling or files that were not requested (for example a generator script when something was to be generated once); suggest extras instead.
- **Temporary files:** the scratchpad and the temp folder are fine to use, also for a long time while something there is still useful (say what is kept and why). What is no longer needed is deleted when its task is done (one-off scripts, screenshots, browser profiles, downloads, build or test output outside the project); prefer tools that reuse one output folder. Temporary items you did not create: report them (what, size, age, safe to delete?) and delete them only with the user's approval.

## Branches (two versions, on purpose)

**Only for the Setup repository itself.** A project made from it has one version and replaces this section with its own branch rules (README "Starting a new project", step 2). If you find this section in a project repository (its `origin` is not the Setup), it was not replaced yet: do not follow it, ask the user.

The boilerplate has two long-lived branches; a new project is cloned from one of them (README "Two versions"):

- `main`: English only.
- `i18n`: `main` plus languages (English and Arabic, right to left; contract "Languages" there).

Keep them in step, always in this direction:

1. **Check the branch first.** Every change starts by knowing which branch it belongs to.
2. **Anything that is not about languages** (features, fixes, rules, tests, tooling) is made on `main` first, with its tests, then `main` is merged into `i18n`. There, its new visible texts get keys in both language files (the parity tests fail otherwise), and it is checked in Arabic too (the testing level it needs). Both branches are pushed.
3. **Language work** (texts, translations, right to left, the language switch, `Accept-Language`) is made only on `i18n`.
4. **Never merge `i18n` into `main`,** and never cherry-pick language work into it. A request on the language branch that is not about languages is made on `main` first; if that is unclear, ask.
5. Merge conflicts keep both sides' intent: `main`'s change, in the language branch's translated form.

## Rules and approvals

The rule files are this project's standard. **When a task would break or bend a rule, conflicts with the contract below, or needs something the rules do not cover, stop and ask before doing it.** Say which rule, why the task conflicts with it, and the options (for example: follow the rule another way, make a one-off exception, or change the rule).

Always ask first, even when the task seems to require it:

- adding, removing or replacing a dependency (say what it adds to the bundle or the server, and why nothing existing fits)
- changing the API contract, a response shape or an endpoint the client uses
- changing security settings (auth, cookies, CORS, rate limits, secrets, bcrypt cost, sanitising, redaction, caching headers)
- schema or data changes that affect existing documents (renamed or removed fields, new required fields, changed indexes)
- deleting, skipping or loosening tests, or accepting new screenshots without looking at them
- changing these rule files (`CLAUDE.md`) or the conventions in the READMEs
- changing the Claude setup in `.claude/` (settings, hook checks, skills): suggest it, add it only when the user agrees
- anything outside the requested scope

An approval covers that task only. When the user approves a lasting exception, update the rule in the same change, so the files never disagree with what the code does.

## Testing levels

Test in proportion to what the change touches; the full run is for shared parts, not every change. Every change still comes with its own tests (new or updated), and the pre-commit hook lints the staged files.

| Level | When | What runs |
|---|---|---|
| **1. Targeted** (while working) | every change | unit tests of the changed files; the E2E spec of the affected flow or page (desktop only while iterating); for a visible change, the screenshots of that page only, looked at |
| **2. Part** (task done) | before reporting a task as done | the full unit suite of each part that changed; the affected E2E specs on every device (`desktop`, `mobile`, `android-small`, `iphone`: most people use the app on a phone) |
| **3. Full** | the change touches something shared (below), before a push, or when the user asks | both parts: `npm run lint`, `npm test`; client `npm run build` and the full `npm run e2e` |

**Shared (level 3):** the API contract or an endpoint the client uses, auth and sessions, `router/`, `components/layout/`, `styles/theme.css` or `base.css`, a ui component used on many pages, `lib/`, `app.js` and global middleware, `app.config.js`, the E2E setup (`e2e-server.js`, accounts, `fixtures.js`, `playwright.config.js`), dependencies. Unsure: choose the higher level.

**Running a level and reporting it:** the `testing-level` skill (the commands per level, what to do with failures, the report).

- **Bug fixes:** add a test that reproduces the bug. Prove it fails without the fix (by undoing it once) only when the cause is not obvious.
- **No repeat runs:** do not run the same suite again when nothing it covers changed since it passed (for example when splitting work into several commits), unless the user asks.
- **Coverage thresholds** (both parts): statements, functions and lines 90%, branches 85% (`server/jest.config.js`, `client/vite.config.js`); `npm run test:coverage` fails below them. Coverage is ~99% today; raise the floor when it stays higher, never lower it without the user's approval.
- **CI** (`.github/workflows/ci.yml`, README "CI") runs level 3 on GitHub after every push and pull request: both parts' lint, unit tests with coverage, the client build with its first-page size budget, and the E2E run **without the screenshot comparisons** (Linux draws text differently from the approved Windows ones). So screenshots stay a local check: look at them before pushing a visible change. The pre-push hook (both unit suites with coverage) stays the quick check that stops a broken push before it leaves the machine; run level 3 locally whenever the list above applies, CI confirms it. A red CI run is fixed before anything else is pushed on top of it.

## Lists and pagination (contract)

Every endpoint that returns a list is paginated; none returns all documents at once.

- **Query:** `?page=1&limit=20`. `page` starts at 1; `limit` defaults to 20 and is at most 100. Optional `sort` (only values the endpoint allows, `-` prefix for descending, e.g. `sort=-createdAt`) and `search` (free text, trimmed).
- **Response:** `data: { items: [...], pagination: { page, limit, totalItems, totalPages } }`. An empty list is `items: []` with `totalItems: 0`, never a 404.
- **Server:** validate with `paginationQuery(...)` and read with `paginate(...)` (`server/README.md`, "Lists and pagination"). **Client:** `PaginationHandler` plus a query hook keyed by the parameters (`client/README.md`, "Lists with pagination", with the recipe as code); the working example is the admin **Users** page (`GET /api/users`), which a project may remove (README, "Starting a new project", step 5).

## Running both

- Server: `cd server && npm run dev` (port 5000). Client: `cd client && npm run dev` (port 5200).
- The client finds the server through `VITE_BASE_URL` (`client/.env`); the server allows the client through `CORS_ORIGINS` (`http://localhost:5200` by default in development).
- Node: `.nvmrc` (24). The root `package.json` only holds repository tooling (husky): a **pre-commit** hook lints and fixes the staged files of both parts (lint-staged); a **pre-push** hook runs both unit suites with their coverage thresholds (`test:coverage`, about 3 minutes), and skips each part whose code in the pushed commits already passed (`scripts/unit-tests.js`). It always tests the pushed commits' own code: pushing a branch other than the checked-out one runs its suites in a temporary git worktree (with the checkout's packages, so only when that part's `package-lock.json` is the same; otherwise the push stops and asks to check the branch out). To run both suites, use `npm test` in the root: each part's pass is remembered for that exact code (its folder plus the root tooling, tracked and new files; root docs left out), so the push after it is instant, and after an edit only the changed part runs again. Never skip them (`--no-verify`) without the user's approval; fix the reported error instead.

## End-to-end tests (both parts together)

- `cd client && npm run e2e` runs Playwright against the real API. It starts `server`'s `npm run e2e:server` (in-memory database, port 5100, accounts from `server/scripts/e2e-accounts.json`) and a production build of the client on port 5300 (`vite preview`), so the development servers keep running and no real data is touched.
- The E2E server raises the general rate limit and the failed-login limit (the whole run comes from one IP, and the wrong-password tests run on every device; the server's own tests check the real login limit); the password-reset limits stay as in production, so their tests still mean something.
- A change to the contract or to a flow updates the E2E tests too (`client/e2e/`), and, when a flow needs data, `server/scripts/e2e-server.js` / `e2e-accounts.json` in the same change.
- Which E2E tests a change needs: "Testing levels" above. For a change people can see, the new or changed screenshots are always looked at (see `client/CLAUDE.md`).

## Records admins manage (pattern)

Records that other records refer to are never deleted while in use: a delete would leave references pointing nowhere.

- **Deactivate instead:** such a record has `active` (missing = active), a list filter `?status=active|inactive` (`statusFilter`) and `PATCH /api/<records>/:id/status` with `statusSchema` (`{ active: true | false }`, both in `server/src/validations/common.validation.js`).
- **Delete only when unused:** `DELETE` counts what refers to the record (`server/src/services/usage.service.js`, one `COUNTERS` entry per kind of reference, added in the same change as the reference) and answers `409` with `data: { usage: { <what>: <count> } }` when it is in use.
- **Client:** `confirmDelete` (`client/src/utils/confirmDelete.js`) asks first and, on `409`, offers to deactivate instead; `RowActions` (`client/src/components/RowActions/`) is the row's "⋮" menu. The example is the admin Users page.

## Response contract

Every server response, success or failure, has the same shape (`server/src/utils/response.util.js`):

```js
{ success: true,  message, data }             // data is null when there is nothing to return
{ success: false, message, errors?, data? }   // errors: message per field; data: extra facts
```

- The client unwraps it in one place (`client/src/lib/axiosInstance.js`): service functions return `data`; every failure becomes an `ApiError` (`status`, `message`, `errors`, `data`, `requestId`).
- The client's fake server (`client/tests/mocks/responses.js`) builds responses with the same shape. If the contract changes, update `server/src/utils/response.util.js`, `client/src/lib/apiError.js`, `client/tests/mocks/responses.js` and both READMEs together.
- Every response carries `X-Request-Id` (exposed to the browser through CORS); `ApiError.requestId` holds it, so a reported error can be found in the server logs.

## Languages (contract)

- Languages: `en` (default) and `ar` (right to left). The client sends the user's choice as `Accept-Language` on every request; the server answers every `message`, every validation message in `errors` and the emails it sends because of that request in that language, and says which in `Content-Language` (with `Vary: Accept-Language`). Anything else, or no header, is English.
- Texts live in `src/locales/<code>.json` on each side (the client's for the UI, the server's for its messages, emails and PDFs), with the same keys in every language; a parity test on each side fails when a key or `{placeholder}` is missing. Code uses keys, never visible text.
- A new language: a `<code>.json` on both sides, an entry in `client/src/lib/i18n.js`, `client/index.html` and `server/src/utils/i18n.util.js`, and E2E pages for it.

## Auth contract

- `POST /api/auth/login` `{ identifier, password }` → `data: { token, sessionExpiresAt }` + httpOnly `refreshToken` cookie.
- `POST /api/auth/refresh-token` (cookie) → new token + new cookie; the old refresh token stops working (rotation). Two refreshes with the same cookie at the same moment: one gets the new cookie, the others `401` (never two new cookies). The client ends the session only on `401` / `403` from it; any other failure keeps the login.
- `POST /api/auth/logout` (cookie) ends this device; `POST /api/auth/logout-all` (access token) ends every device.
- `POST /api/auth/forgot-password` `{ email }` → always the same `200` answer (never reveals whether the account exists); emails a link to `<CLIENT_URL>/reset-password?token=<64 hex>`, valid 30 minutes and once. `500` when email is not configured.
- `POST /api/auth/reset-password` `{ token, password }` → `200`, ends every session of the account and clears the cookie; `400` with "This reset link is invalid or has expired" for an unknown, used or expired token. New passwords: 8–72 characters with a letter and a number (server `passwordRule`, client `resetPasswordSchema`).
- `GET /api/users/me` (access token) → `data: { user: { name, username, email, role } }`.
- `GET /api/users` (access token, **admin only**) → a paginated list of users (see "Lists and pagination"); `search` matches name, username or email; `role` and `status` (`active` / `inactive`) filter; `sort` is one of `name`, `-name`, `createdAt`, `-createdAt` (default `-createdAt`). Each item: `{ id, name, username, email, role, active, createdAt }`.
- Admins manage accounts (**admin only**; which roles an admin manages: `MANAGES` in `server/src/services/user.service.js`, mirrored in `client/src/constants/appConstants.js`): `POST /api/users` `{ name, username, email, password, role }` → `201`, `data: { user }` (the list item's shape); `PATCH /api/users/:id` `{ name?, username?, email?, password?, role? }` → `data: { user }` (a new password ends the account's sessions); `PATCH /api/users/:id/status` `{ active: true | false }` → `data: { user }`; `DELETE /api/users/:id` → `200`, or `409` with `data: { usage: { <what>: <count> } }` when other records use the account ("Records admins manage"). Nobody changes their own role or status or deletes themselves (`400`). A taken email or username is `409`.
- A deactivated account: login `403` ("This account has been deactivated", only after the right password), its sessions end, a refresh is `401`, and role-checked routes refuse its access token with `401` (routes that only check the token accept it until it expires, a few minutes). Accounts without the field count as active.
- `PATCH /api/users/me` (access token) `{ name?, email? }` → `data: { user }` (same shape); other fields are refused (`400`, `errors.unknownFields`), an email of another account is `409`.
- Access token: `Authorization: Bearer <token>`, short-lived; kept in memory by the client, refreshed on 401 and on page load.
- Roles: `admin`, `user` (`server/src/models/user.model.js`). The client lists them in `ROLES` (`client/src/constants/appConstants.js`), sets each page's `roles` in `client/src/router/RouteConfig.jsx` and each role's sidebar in `client/src/constants/menuItems.jsx`, and shows its name from `roles.<role>` in `client/src/locales/en.json` and `ar.json`; a new role needs the server and all four.
- Status codes the client relies on: 401 = not logged in / session expired (triggers a refresh), 403 = not allowed, 503 = database unavailable (shown as such), 429 = rate limited.
