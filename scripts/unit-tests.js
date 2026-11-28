// Both unit suites with their coverage thresholds (what the pre-push hook checks), remembering which code passed.
//   node scripts/unit-tests.js          run both (root `npm test`); each part's pass is remembered for its exact code
//   node scripts/unit-tests.js --push   the pre-push hook: run only the parts whose code in a pushed commit has not
//                                       passed yet (a client-only change skips the server suite, and the reverse)
// A part's "exact code" is its folder plus the root files both parts run with (tooling such as this script,
// package.json, .nvmrc, .gitattributes), taken from git's tree id of the working directory (tracked and new files,
// not ignored ones, with the line endings a commit gets): one changed byte there means running that part again.
// The root's docs (`docs/`, `*.md`) are left out: no test reads them. Remembered in .git/ (local, never committed;
// a fresh clone runs everything), together with the Node version.
// Tests: server/tests/unit/scripts/unit-tests.test.js (the server suite runs them; its key includes this folder).
const { execFileSync, execSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
// Run in this order; the first failure stops the rest
const PARTS = ['server', 'client'];
// Remembered passes (the newest ones); older ones are dropped
const KEEP = 40;

// git without a shell: cmd.exe would drop the ^ in sha^{tree}
const git = (args, env = {}) => execFileSync('git', args, {
    cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'ignore'],
}).trim();

// What a part's tests depend on, from a root tree listing (`git ls-tree`: mode, type, id, tab, name per line): the
// part's own folder and the root's other entries, without the other parts and the docs. A folder's id changes with
// anything inside it, so this covers every file below.
const keyFromListing = (listing, part, nodeVersion = process.version) => {
    const entries = listing.split('\n').filter((line) => {
        const name = line.split('\t')[1];
        return name === part || (name && !PARTS.includes(name) && name !== 'docs' && !name.endsWith('.md'));
    });
    const hash = crypto.createHash('sha1').update(entries.join('\n')).digest('hex');
    return `${part} ${hash} node-${nodeVersion}`;
};

const partKey = (tree, part) => keyFromListing(git(['ls-tree', tree]), part);

// pre-push gets one line per ref: <local ref> <local sha> <remote ref> <remote sha>; deleting a ref sends zeros.
// No list at all (unknown): every part. Only deletions: nothing is pushed, nothing to test.
const partsToRun = (stdin, { done, keyOf = partKey, treeOf = (sha) => git(['rev-parse', `${sha}^{tree}`]) }) => {
    const lines = stdin.split('\n').map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) {
        return PARTS;
    }
    const trees = lines.map((line) => line.split(/\s+/)[1])
        .filter((sha) => sha && !/^0+$/.test(sha))
        .map(treeOf);
    return PARTS.filter((part) => trees.some((tree) => !done.has(keyOf(tree, part))));
};

const gitDir = () => git(['rev-parse', '--absolute-git-dir']);
const cacheFile = () => path.join(gitDir(), 'unit-tests-passed');

// The tree id of the working directory, built in a separate index so the real one (what is staged) is untouched
const workingTree = () => {
    const index = path.join(gitDir(), 'unit-tests-index');
    try {
        if (fs.existsSync(path.join(gitDir(), 'index'))) {
            fs.copyFileSync(path.join(gitDir(), 'index'), index);
        }
        git(['add', '-A'], { GIT_INDEX_FILE: index });
        return git(['write-tree'], { GIT_INDEX_FILE: index });
    } finally {
        fs.rmSync(index, { force: true });
    }
};

const passed = () => (fs.existsSync(cacheFile()) ? fs.readFileSync(cacheFile(), 'utf8').split('\n').filter(Boolean) : []);

const remember = (key) => {
    fs.writeFileSync(cacheFile(), `${[...passed().filter((line) => line !== key), key].slice(-KEEP).join('\n')}\n`);
};

const run = (parts) => {
    const before = workingTree();
    for (const part of parts) {
        // From inside each part: the in-memory MongoDB finds its downloaded binary from the folder npm starts in
        execSync('npm run test:coverage --silent', { cwd: path.join(ROOT, part), stdio: 'inherit' });
        // Remembered as soon as it passes (a later part failing does not undo it), and only when nothing changed
        // while it ran
        if (workingTree() === before) {
            remember(partKey(before, part));
        }
    }
};

if (require.main === module) {
    try {
        let parts = PARTS;
        if (process.argv.includes('--push')) {
            let stdin = '';
            try {
                stdin = fs.readFileSync(0, 'utf8');
            } catch {
                // No list of refs: check everything
            }
            parts = partsToRun(stdin, { done: new Set(passed()) });
            for (const part of PARTS.filter((name) => !parts.includes(name))) {
                console.log(`${part}: unit tests already passed for this exact code (scripts/unit-tests.js): skipped.`);
            }
        }
        run(parts);
    } catch (error) {
        // A failing suite has printed its own output
        process.exit(error.status ?? 1);
    }
}

module.exports = { keyFromListing, partsToRun, PARTS };
