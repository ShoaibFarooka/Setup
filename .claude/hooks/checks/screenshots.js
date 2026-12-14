// New or changed screenshots are approved only after someone looked at each one (client/CLAUDE.md, "Looks"). After a
// run that writes them (--update-snapshots, npm run e2e:update), this lists the ones git sees as new or changed, so
// none is accepted unseen.
const { execFileSync } = require('node:child_process');

const listChanged = (projectDir) => execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: projectDir, encoding: 'utf8' })
    .split('\n')
    .filter((line) => line.includes('__screenshots__/') && line.endsWith('.png'))
    .map((line) => line.slice(3).trim());

module.exports = {
    event: 'post',
    rule: 'Open and look at every new or changed screenshot before saying the work is done (client/CLAUDE.md, "Looks")',
    check: (command, { projectDir } = {}, list = listChanged) => {
        if (!/--update-snapshots|\be2e:update\b|\s-u\b.*playwright|playwright.*\s-u\b/.test(command)) {
            return undefined;
        }
        const changed = list(projectDir);
        return changed.length > 0
            ? `${changed.length} screenshot(s) new or changed since the last commit; open each one:\n${changed.map((file) => `  ${file}`).join('\n')}`
            : undefined;
    },
};
