# A project's own hook checks

Empty in the Setup. A project adds its own checks here, one file each, in the same form as the generic ones in `../`
(`{ event: 'pre' | 'post', rule, check(command, context) }`), with tests in `server/tests/unit/claude-hooks.test.js`.
The generic checks stay as they came from the Setup, so later Setup fixes merge without conflicts (root `CLAUDE.md`,
"Growing the Claude setup").
