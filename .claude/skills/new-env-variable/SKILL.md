---
name: new-env-variable
description: Use when adding, renaming or removing an environment variable on the server or the client.
---

# An environment variable

Never read or print the real secrets file; ask the owner for values. A security setting (auth, cookies, CORS, rate
limits, secrets) needs the owner's approval first.

## Server (`server/README.md`, "Environment variables")
1. Only `src/configs/app.config.js` reads `process.env`: add it to the Yup schema with the `string()` / `number()` /
   `boolean()` helpers (an empty value counts as not set), required or with a default.
2. Put it in the exported `config` object; everything else imports `config`.
3. Add it to `.env.example` (a safe example value, a comment) and to the README table (name, required, default, meaning).
4. Test it in the config tests (`loadConfig({...})`): the default, a valid value, an invalid one refused.
5. Tell the owner to set it in their own `.env` (and in production before deploying).

## Client (`client/README.md`, "Environment variables")
1. Only `src/config/appConfig.js` reads `import.meta.env`; the name starts with `VITE_`.
2. Never a secret: Vite builds it into the app, visible to anyone.
3. Add it to `.env.example` and the README table; a test where it changes behaviour.
4. A change needs a rebuild to take effect.
