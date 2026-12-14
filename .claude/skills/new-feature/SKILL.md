---
name: new-feature
description: Use when adding a new feature or resource end to end (a new model, endpoints, a page) — the order of the layers on the server and the client, and what each needs.
---

# A new feature, server and client

Ask first if it changes the API contract, adds a dependency, or touches security (root `CLAUDE.md`, "Rules and
approvals"). Work on a short branch for anything larger than a fix.

## Server (`server/README.md`, "Adding a new feature")
1. Model (`src/models/<name>.model.js`) with an index for every field filtered, sorted or looked up by.
2. Repository: the only place that uses the model; lean reads with projections; lists through `paginate(...)`.
3. Service: the business rules; `throwError('<key>', status)` with locale keys; deleting a record others use answers
   `409` through `usage.service.js` (register its counter; root `CLAUDE.md`, "Records admins manage").
4. Validation: Yup schemas; `validateRequest` / `validateQuery(paginationQuery(...))` / `validateParams(idParams)`.
5. Controller (HTTP only) and routes (`authenticateRequest`, `verifyRole`), mounted in `routes/index.routes.js`.
6. Texts in `src/locales/en.json` **and** `ar.json` (`server/README.md`, "Languages"). Changes worth recording go
   through the `audit` middleware, with a `LABELS` entry for a new kind of record (`server/CLAUDE.md`, "Patterns").
7. Tests: unit for the service, integration with supertest; E2E data in `scripts/e2e-server.js` if a flow needs it.

## Client (`client/README.md`, "Adding a new feature")
1. Service `services/<feature>Service.js` (one function per route), query keys in `hooks/queryKeys.js`.
2. Hooks: `useQuery` (lists: `keepPreviousData`, `list-page` skill) and `useMutation` invalidating the keys.
3. Validation schema in `validations/` mirroring the server's rules (message keys).
4. Page in `pages/<feature>/<Page>/` from `@/components/ui` only; texts in `src/locales/en.json` **and** `ar.json`;
   works at 360px and right to left.
5. Route in `router/RouteConfig.jsx` (`lazy()`, `roles`) and the menu in `constants/menuItems.jsx`.
6. Tests: MSW handlers with `success()` / `failure()`, page test with `renderApp`, schema test; E2E flow spec (picks
   through `choose()`, menus through `chooseMenuItem()`, saves through `save()`), the page in `e2e/pages.js` (a11y,
   layout, screenshots: `screenshots` skill).

## Both
- A contract change: update the root `CLAUDE.md` contract, both READMEs and both sides' tests together.
- Finish with testing level 3 when the contract or shared parts changed (`testing-level` skill), otherwise level 2.
