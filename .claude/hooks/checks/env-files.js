// The server's .env holds the secrets (database, tokens, email). Claude never reads, prints or edits it
// (server/CLAUDE.md, "Security"); .claude/settings.json denies the file tools, this covers shell commands
// (cat, type, Get-Content, sed, ...). .env.example has no secrets and stays open. Commands that only check that the
// file exists or is ignored are fine.
const path = require('node:path');

// The file as a path in the command; a name inside brackets (a permission rule such as Read(/server/.env) being
// written to the settings) is text, not the file
const SECRET_FILE = /(^|[\s"'=<>/\\])\.env(\.(local|production|development|test))?(?=$|[\s"'<>;|&])/;
const ONLY_CHECKS = /^\s*(git\s+(check-ignore|status)|ls|test\s+-[ef]|Test-Path)\b/;

module.exports = {
    event: 'pre',
    rule: 'Never read, print or edit the server\'s .env (server/CLAUDE.md, "Security"); ask the owner for what you need from it',
    check: (command, { cwd = '', projectDir = '' } = {}) => {
        if (ONLY_CHECKS.test(command) || !SECRET_FILE.test(command)) {
            return undefined;
        }
        const inServer = path.resolve(cwd).toLowerCase().startsWith(path.join(projectDir, 'server').toLowerCase());
        const namesServer = /server[\\/]+\.env|cd\s+["']?(\.\/)?server\b/.test(command);
        return inServer || namesServer ? 'The command touches server/.env.' : undefined;
    },
};
