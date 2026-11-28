// Both unit suites with their coverage thresholds (what the pre-push hook checks), remembering which code passed.
//   node scripts/unit-tests.js          run both (root `npm test`); each part's pass is remembered for its exact code
//   node scripts/unit-tests.js --push   the pre-push hook: run only the parts whose code in a pushed commit has not
//                                       passed yet (a client-only change skips the server suite, and the reverse),
//                                       on that commit's code: when it differs from the checked-out code (pushing
//                                       another branch), in a temporary git worktree of the commit
// A part's "exact code" is its folder plus the root files both parts run with (tooling such as this script,
// package.json, .nvmrc, .gitattributes), taken from git's tree id of the working directory (tracked and new files,
// not ignored ones, with the line endings a commit gets): one changed byte there means running that part again.
// The root's docs (`docs/`, `*.md`) are left out: no test reads them. Remembered in .git/ (local, never committed;
// a fresh clone runs everything), together with the Node version.
// Tests: server/tests/unit/scripts/unit-tests.test.js (the server suite runs them; its key includes this folder).
const { execFileSync, execSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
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

// What a push still has to test: { part, sha, key } per part and pushed commit whose code has not passed yet (the
// same code pushed on two refs counts once). pre-push gets one line per ref: <local ref> <local sha> <remote ref>
// <remote sha>; deleting a ref sends zeros. No list at all (unknown): every part, on the checked-out code (sha null).
// Only deletions: nothing is pushed, nothing to test.
const pendingRuns = (stdin, { done, keyOf = partKey, treeOf = (sha) => git(['rev-parse', `${sha}^{tree}`]) }) => {
    const lines = stdin.split('\n').map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) {
        return PARTS.map((part) => ({ part, sha: null, key: null }));
    }
    const runs = [];
    const seen = new Set();
    for (const sha of lines.map((line) => line.split(/\s+/)[1]).filter((value) => value && !/^0+$/.test(value))) {
        const tree = treeOf(sha);
        for (const part of PARTS) {
            const key = keyOf(tree, part);
            if (!done.has(key) && !seen.has(key)) {
                seen.add(key);
                runs.push({ part, sha, key });
            }
        }
    }
    return runs;
};

// Whether a run can use the checked-out code: no commit named (a plain run), or the commit's code for that part is
// the checked-out code. Otherwise the pushed commit is tested in a worktree of its own.
const runsInPlace = ({ part, sha, key }, workingKeyOf) => sha === null || key === workingKeyOf(part);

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

// From inside each part: the in-memory MongoDB finds its downloaded binary from the folder npm starts in
const runSuite = (folder) => execSync('npm run test:coverage --silent', { cwd: folder, stdio: 'inherit' });

// A pushed commit that is not the checked-out code: its own copy in a temporary git worktree, using the checkout's
// installed packages (a directory link to node_modules), which is only right when the part's lock file is the same.
// Otherwise the push stops: checking out the branch and pushing from there tests it in place.
const runInWorktree = ({ part, sha }, workingTreeId) => {
    const lockOf = (tree) => git(['rev-parse', `${tree}:${part}/package-lock.json`]);
    if (lockOf(sha) !== lockOf(workingTreeId)) {
        throw Object.assign(new Error(`${part}: the pushed commit ${sha.slice(0, 7)} has other dependencies than the checked-out code `
            + '(package-lock.json): check that branch out and push again, so its tests run with its own packages.'), { status: 1 });
    }
    // The real, long path: Windows may give the temp folder as a short name (C:\Users\JOHNDO~1\...), and Vitest started
    // there mixes both forms of the same folder and cannot find its own files
    const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'unit-tests-push-')));
    const link = path.join(dir, part, 'node_modules');
    try {
        git(['worktree', 'add', '--detach', dir, sha]);
        fs.symlinkSync(path.join(ROOT, part, 'node_modules'), link, 'junction');
        console.log(`${part}: testing the pushed commit ${sha.slice(0, 7)} in a temporary worktree (it is not the checked-out code).`);
        runSuite(path.join(dir, part));
    } finally {
        // The link goes first, and only the link: removing the worktree must never reach the checkout's packages
        if (fs.existsSync(link)) {
            fs.unlinkSync(link);
        }
        if (fs.existsSync(link)) {
            // Left in place rather than risk deleting through the link
            console.error(`Could not remove the link ${link}: remove it, then the worktree (git worktree remove --force ${dir}).`);
        } else {
            git(['worktree', 'remove', '--force', dir]);
            fs.rmSync(dir, { recursive: true, force: true });
        }
    }
};

const run = (runs) => {
    const before = workingTree();
    for (const pending of runs) {
        if (runsInPlace(pending, (part) => partKey(before, part))) {
            runSuite(path.join(ROOT, pending.part));
            // Remembered as soon as it passes (a later part failing does not undo it), and only when nothing changed
            // while it ran
            if (workingTree() === before) {
                remember(partKey(before, pending.part));
            }
        } else {
            runInWorktree(pending, before);
            remember(pending.key);
        }
    }
};

if (require.main === module) {
    try {
        let runs = PARTS.map((part) => ({ part, sha: null, key: null }));
        if (process.argv.includes('--push')) {
            let stdin = '';
            try {
                stdin = fs.readFileSync(0, 'utf8');
            } catch {
                // No list of refs: check everything
            }
            runs = pendingRuns(stdin, { done: new Set(passed()) });
            for (const part of PARTS.filter((name) => !runs.some((pending) => pending.part === name))) {
                console.log(`${part}: unit tests already passed for this exact code (scripts/unit-tests.js): skipped.`);
            }
        }
        run(runs);
    } catch (error) {
        // A failing suite has printed its own output; anything else says what went wrong
        if (!error.stdout && error.message && !error.message.startsWith('Command failed')) {
            console.error(error.message);
        }
        process.exit(error.status ?? 1);
    }
}

module.exports = { keyFromListing, pendingRuns, runsInPlace, PARTS };
