// The project's hooks: Claude Code runs this before (pre) and after (post) every shell command, and it runs the
// checks in checks/ (generic, from the Setup) and checks/project/ (this project only). Registered in
// .claude/settings.json. Tests: server/tests/unit/claude-hooks.test.js.
//
// A check is a module: { event: 'pre' | 'post', rule, check(command, context) }. check returns (or resolves to) a
// message, or nothing when the command is fine. Before a command, a message refuses it (exit code 2, the message is
// shown to Claude with the rule). After a command, messages are shown to Claude as reminders (the command already
// ran). Add a rule by adding a file; never edit the Setup's files here, so updating from the Setup never conflicts.
const fs = require('node:fs');
const path = require('node:path');

const CHECKS_DIR = path.join(__dirname, 'checks');

const loadChecks = (dir = CHECKS_DIR) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
        return loadChecks(file);
    }
    return entry.name.endsWith('.js') ? [{ name: path.relative(CHECKS_DIR, file).replaceAll('\\', '/'), ...require(file) }] : [];
});

// -> [{ name, rule, message }] for the checks of this event that have something to say
const runChecks = async (event, command, context, checks = loadChecks()) => {
    const found = [];
    for (const { name, event: when, rule, check } of checks) {
        if (when === event) {
            const message = await check(command, context);
            if (message) {
                found.push({ name, rule, message });
            }
        }
    }
    return found;
};

const format = (found) => found.map(({ name, rule, message }) => `${message}\n  Rule: ${rule} (.claude/hooks/checks/${name})`).join('\n');

const main = async () => {
    const event = process.argv[2];
    let input = '';
    for await (const chunk of process.stdin) {
        input += chunk;
    }
    let data;
    try {
        data = JSON.parse(input);
    } catch {
        return 0;
    }
    const command = data.tool_input?.command;
    if (typeof command !== 'string') {
        return 0;
    }
    const found = await runChecks(event, command, { cwd: data.cwd || process.cwd(), projectDir: path.join(__dirname, '..', '..') });
    if (found.length === 0) {
        return 0;
    }
    process.stderr.write(`${event === 'pre' ? 'Refused' : 'Reminder'} (.claude/hooks):\n${format(found)}\n`);
    return 2;
};

if (require.main === module) {
    main().then((code) => process.exit(code), (error) => {
        // A broken check must not block all work: report it and let the command run
        process.stderr.write(`.claude/hooks/run.js failed: ${error.message}\n`);
        process.exit(1);
    });
}

module.exports = { loadChecks, runChecks };
