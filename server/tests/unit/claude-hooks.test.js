// The Claude Code hooks (.claude/hooks, registered in .claude/settings.json): each check, and the entry
// point as Claude Code runs it. They live at the repository root, which has no test runner of its own; the server's
// suite runs them (same Node, CommonJS).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const HOOKS = path.join(__dirname, '..', '..', '..', '.claude', 'hooks');
const PROJECT = path.join(HOOKS, '..', '..');
const { loadChecks, runChecks } = require(path.join(HOOKS, 'run.js'));
const envFiles = require(path.join(HOOKS, 'checks', 'env-files.js'));
const git = require(path.join(HOOKS, 'checks', 'git.js'));
const screenshots = require(path.join(HOOKS, 'checks', 'screenshots.js'));

const atRoot = { cwd: PROJECT, projectDir: PROJECT };
const inServer = { cwd: path.join(PROJECT, 'server'), projectDir: PROJECT };

describe('Claude Code hooks', () => {
    test('every check in checks/ is loaded, with its event, rule and check (checks/project/ holds none in the Setup)', () => {
        const checks = loadChecks();

        expect(checks.map(({ name }) => name).sort()).toEqual(['env-files.js', 'git.js', 'screenshots.js']);
        checks.forEach((check) => {
            expect(['pre', 'post']).toContain(check.event);
            expect(check.rule).toEqual(expect.any(String));
            expect(check.check).toEqual(expect.any(Function));
        });
    });

    // A project adds its own checks in checks/project/: they are loaded like the generic ones, other files are not
    test('checks in a subfolder are loaded with their folder in the name; files that are not .js are left out', () => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-checks-'));
        try {
            fs.mkdirSync(path.join(dir, 'project'));
            fs.writeFileSync(path.join(dir, 'project', 'mine.js'), "module.exports = { event: 'pre', rule: 'Mine', check: () => undefined };");
            fs.writeFileSync(path.join(dir, 'project', 'README.md'), 'notes');

            expect(loadChecks(dir).map(({ name, rule }) => ({ name, rule }))).toEqual([{ name: expect.stringMatching(/project\/mine\.js$/), rule: 'Mine' }]);
        } finally {
            fs.rmSync(dir, { recursive: true, force: true });
        }
    });

    describe('env-files: the server\'s .env is never read, printed or edited', () => {
        test.each([
            ['cat server/.env', atRoot],
            ['type server\\.env', atRoot],
            ['sed -i "s/a/b/" server/.env.production', atRoot],
            ['cd server && cat .env', atRoot],
            ['Get-Content .env', inServer],
            ['node -e "require(\'fs\').readFileSync(\'.env\')"', inServer],
        ])('refuses %s', (command, context) => {
            expect(envFiles.check(command, context)).toEqual(expect.any(String));
        });

        test.each([
            ['cat server/.env.example', atRoot],
            ['cat client/.env', atRoot],
            ['git check-ignore -v server/.env', atRoot],
            ['ls server/.env', atRoot],
            ['test -f server/.env && echo set', atRoot],
            // A permission rule written to the settings names the file without touching it
            ['node write-settings.js "Read(/server/.env)"', atRoot],
            ['npm test', inServer],
        ])('allows %s', (command, context) => {
            expect(envFiles.check(command, context)).toBeUndefined();
        });
    });

    describe('git: hooks never skipped, no force push, Claude never an author', () => {
        test.each([
            'git commit -m "x" --no-verify',
            'git push --no-verify origin dev',
            'git commit -n -m "x"',
            'git push --force origin dev',
            'git push -f',
            'git push --force-with-lease',
            'cd repo && git push --force origin dev',
            'git commit -m "Fix\n\nCo-Authored-By: Claude Opus <noreply@anthropic.com>"',
            'git add -A && git commit -q -F - <<\'EOF\'\nFix\n\nCo-Authored-By: Claude <noreply@anthropic.com>\nEOF',
            'gh pr create --body "Generated with [Claude Code](https://claude.com/claude-code)"',
        ])('refuses %s', (command) => {
            expect(git.check(command)).toEqual(expect.any(String));
        });

        test.each([
            'git push origin dev',
            'git commit -m "Explain the claude code setup"',
            'git log --oneline -n 5',
            'npm test -- -f',
            // The words inside a text, not a command
            'echo "--no-verify is not allowed"',
            'node -e "note(\'the hook refuses `git push --force` and --no-verify\')"',
            'cat > notes.md <<EOF\nthe hook refuses `git push --no-verify`\nEOF',
        ])('allows %s', (command) => {
            expect(git.check(command)).toBeUndefined();
        });
    });

    describe('screenshots: after a run that writes them, the new and changed ones are listed', () => {
        const list = () => ['client/e2e/__screenshots__/visual.spec.js/a-mobile-win32.png'];

        test('lists them after --update-snapshots or e2e:update', () => {
            expect(screenshots.check('npx playwright test e2e/visual.spec.js --update-snapshots', atRoot, list)).toMatch(/1 screenshot\(s\).*\n {2}client\/e2e\/__screenshots__/s);
            expect(screenshots.check('npm run e2e:update', atRoot, list)).toEqual(expect.any(String));
        });

        test('says nothing after other commands, or when none changed', () => {
            expect(screenshots.check('npx playwright test e2e/visual.spec.js', atRoot, list)).toBeUndefined();
            expect(screenshots.check('npm run e2e:update', atRoot, () => [])).toBeUndefined();
        });
    });

    test('runChecks runs only the checks of the event and collects their messages', async () => {
        const checks = [
            { name: 'a.js', event: 'pre', rule: 'A', check: () => 'from a' },
            { name: 'b.js', event: 'post', rule: 'B', check: () => 'from b' },
            { name: 'c.js', event: 'pre', rule: 'C', check: async () => undefined },
        ];

        await expect(runChecks('pre', 'x', {}, checks)).resolves.toEqual([{ name: 'a.js', rule: 'A', message: 'from a' }]);
        await expect(runChecks('post', 'x', {}, checks)).resolves.toEqual([{ name: 'b.js', rule: 'B', message: 'from b' }]);
    });

    describe('run.js as Claude Code runs it (JSON on stdin)', () => {
        const run = (event, input) => spawnSync(process.execPath, [path.join(HOOKS, 'run.js'), event], { input, encoding: 'utf8' });

        test('refuses with exit code 2 and the rule on stderr', () => {
            const result = run('pre', JSON.stringify({ tool_input: { command: 'cat server/.env' }, cwd: PROJECT }));

            expect(result.status).toBe(2);
            expect(result.stderr).toMatch(/Refused[\s\S]*server's \.env[\s\S]*checks\/env-files\.js/);
        });

        test('lets other commands and other tools through (exit code 0, nothing printed)', () => {
            const fine = run('pre', JSON.stringify({ tool_input: { command: 'git status' }, cwd: PROJECT }));
            const fileTool = run('pre', JSON.stringify({ tool_input: { file_path: 'a.js' } }));
            const notJson = run('pre', 'not json');

            [fine, fileTool, notJson].forEach((result) => {
                expect(result.status).toBe(0);
                expect(result.stderr).toBe('');
            });
        });
    });
});
