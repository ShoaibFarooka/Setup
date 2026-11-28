// The root's pre-push script (scripts/unit-tests.js): which suites a push still has to run. It lives outside both
// parts; its tests run here, in the server suite, whose cache key includes the root's scripts/ folder.
const { keyFromListing, pendingRuns, runsInPlace } = require('../../../../scripts/unit-tests');

const entry = (name, id, type = 'tree') => `${type === 'tree' ? '040000' : '100644'} ${type} ${id}\t${name}`;
const listing = (changes = {}) => [
    entry('.nvmrc', changes['.nvmrc'] ?? 'n1', 'blob'),
    entry('CLAUDE.md', changes['CLAUDE.md'] ?? 'm1', 'blob'),
    entry('README.md', changes['README.md'] ?? 'm2', 'blob'),
    entry('client', changes.client ?? 'c1'),
    entry('docs', changes.docs ?? 'd1'),
    entry('package.json', changes['package.json'] ?? 'p1', 'blob'),
    entry('scripts', changes.scripts ?? 's1'),
    entry('server', changes.server ?? 'v1'),
].join('\n');

// A push of one branch: <local ref> <local sha> <remote ref> <remote sha>
const pushOf = (...shas) => shas.map((sha) => `refs/heads/main ${sha} refs/heads/main ${'1'.repeat(40)}`).join('\n');

describe('scripts/unit-tests.js keyFromListing', () => {
    const base = listing();

    test.each([
        ['its own folder', 'server', { server: 'v2' }, undefined],
        ['the root tooling (scripts/)', 'server', { scripts: 's2' }, undefined],
        ['the root package.json', 'client', { 'package.json': 'p2' }, undefined],
        ['the Node version', 'client', {}, 'v99.0.0'],
    ])('a part\'s key changes with %s', (_, part, changes, nodeVersion) => {
        expect(keyFromListing(listing(changes), part, nodeVersion)).not.toBe(keyFromListing(base, part));
    });

    test.each([
        ['the other part', 'server', { client: 'c2' }],
        ['the other part', 'client', { server: 'v2' }],
        ['the root docs (*.md)', 'server', { 'CLAUDE.md': 'm9', 'README.md': 'm8' }],
        ['the root docs/ folder', 'client', { docs: 'd2' }],
    ])('a part\'s key ignores %s', (_, part, changes) => {
        expect(keyFromListing(listing(changes), part)).toBe(keyFromListing(base, part));
    });
});

describe('scripts/unit-tests.js pendingRuns', () => {
    // Fake git: a commit's tree is named after it, and each tree's parts get a key of their own
    const keyOf = (tree, part) => `${part}@${tree}`;
    const treeOf = (sha) => `tree-${sha}`;
    const toRun = (stdin, done = []) => pendingRuns(stdin, { done: new Set(done), keyOf, treeOf });
    const parts = (runs) => runs.map(({ part, sha }) => `${part}@${sha}`);

    test('no list of what is pushed: every part, on the checked-out code', () => {
        expect(toRun('')).toEqual([{ part: 'server', sha: null, key: null }, { part: 'client', sha: null, key: null }]);
    });

    test('a commit nothing has passed on yet: every part, of that commit', () => {
        expect(toRun(pushOf('a'))).toEqual([{ part: 'server', sha: 'a', key: 'server@tree-a' }, { part: 'client', sha: 'a', key: 'client@tree-a' }]);
    });

    test('a part that already passed on the pushed code is skipped', () => {
        expect(parts(toRun(pushOf('a'), ['server@tree-a']))).toEqual(['client@a']);
        expect(toRun(pushOf('a'), ['server@tree-a', 'client@tree-a'])).toEqual([]);
    });

    // Each pushed commit is tested on its own code, not only the first or the checked-out one
    test('several refs: the parts of each commit that have not passed', () => {
        expect(parts(toRun(pushOf('a', 'b'), ['server@tree-a', 'client@tree-a', 'client@tree-b']))).toEqual(['server@b']);
        expect(parts(toRun(pushOf('a', 'b')))).toEqual(['server@a', 'client@a', 'server@b', 'client@b']);
    });

    test('the same code pushed on two refs is tested once', () => {
        expect(parts(toRun(pushOf('a', 'a')))).toEqual(['server@a', 'client@a']);
    });

    test('a push that only deletes a branch tests nothing', () => {
        expect(toRun(`(delete) ${'0'.repeat(40)} refs/heads/old ${'1'.repeat(40)}`)).toEqual([]);
    });
});

// Pushing another branch than the checked-out one: its code must be tested, not the checked-out code
describe('scripts/unit-tests.js runsInPlace', () => {
    const workingKeyOf = (part) => `${part}@tree-checked-out`;

    test('a plain run, or a pushed commit whose code is the checked-out code: in place', () => {
        expect(runsInPlace({ part: 'server', sha: null, key: null }, workingKeyOf)).toBe(true);
        expect(runsInPlace({ part: 'server', sha: 'a', key: 'server@tree-checked-out' }, workingKeyOf)).toBe(true);
    });

    test('a pushed commit with other code (another branch): in a worktree of its own', () => {
        expect(runsInPlace({ part: 'client', sha: 'b', key: 'client@tree-b' }, workingKeyOf)).toBe(false);
    });
});
