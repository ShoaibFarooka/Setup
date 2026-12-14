---
name: testing-level
description: Use before reporting any change as done, before a commit or push, or when asked to test — picks the testing level (CLAUDE.md "Testing levels"), runs it and reports what is and is not verified.
---

# Run the right testing level and report it

1. **Pick the level** from the root `CLAUDE.md` table, "Testing levels":
   - **1** while working; **2** before saying a task is done; **3** when the change touches something shared (the list
     under the table: contract, auth, `router/`, `components/layout/`, `theme.css`/`base.css`, a ui component used on many
     pages, `lib/`, `app.js`/middleware, `app.config.js`, the E2E setup, dependencies), before a push, or when asked.
     Unsure: the higher one.
2. **Run it** (commands in the table; one runner at a time, a busy machine crashes browsers):
   - **1:** `npx vitest related --run <files>` (client), `npm test -- --findRelatedTests <files>` (server, always via
     `npm test`); the affected E2E spec on `--project=desktop`; a visible change: that page's screenshots (`screenshots`
     skill).
   - **2:** the full unit suite of each part that changed (`npm test` in it); the affected E2E specs on every project
     (no `--project`), in Arabic too where the flow has Arabic tests.
   - **3:** both parts `npm run lint` and `npm test`; client `npm run build`, and the full `npm run e2e` with nothing else
     heavy running (four devices: it takes a while; on a machine short of memory, run it in halves with `--project`).
3. **Failures:** read the error before rerunning. A test that fails alone too is a bug; one that passes alone 3 of 3 is
   flaky: say so, with the numbers. Never skip, delete or loosen a test (ask first).
4. **No repeat runs:** do not run a suite again when nothing it covers changed since it passed.
5. **Report**, in the reply: the level, each command and its result in numbers (passed / failed / skipped), the
   screenshots looked at, and what was not covered (for example real devices, the server suite when only the client
   changed).
