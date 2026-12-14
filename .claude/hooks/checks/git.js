// Git rules (CLAUDE.md, "Working rules"): the hooks are never skipped, nothing is force-pushed, and Claude is never
// named as an author. Only a real git or gh command counts: one where a command starts (line start, or after
// ; & | or a bracket), not the same words inside a text (a note, a test case, a message that mentions them).
const START = String.raw`(?:^|[;&|(]\s*|\n\s*)`;
const rx = (source) => new RegExp(source);

const RULES = [
    {
        message: 'This skips the git hooks (--no-verify). Fix the reported error instead; if the owner approves an exception, they run the command themselves.',
        refuse: (command) => rx(String.raw`${START}git\s[^\n|;&]*\b(commit|push|merge|rebase)\b[^\n|;&]*--no-verify`).test(command)
            || rx(String.raw`${START}git\s+commit\b[^\n|;&]*\s-n\b`).test(command),
    },
    {
        message: 'This is a force push. If the owner approves it, they run it themselves.',
        refuse: (command) => rx(String.raw`${START}git\s[^\n|;&]*\bpush\b[^\n|;&]*(--force\b|--force-with-lease\b|\s-f\b|\s\+\S+:)`).test(command),
    },
    {
        message: 'This names Claude as an author or collaborator (a Co-Authored-By: Claude line, or "Generated with Claude Code"). Leave the line out.',
        refuse: (command) => rx(String.raw`${START}(git\s[^\n]*\bcommit\b|gh\s[^\n]*\bpr\b)`).test(command)
            && /co-authored-by:\s*claude|generated with \[?claude code/i.test(command),
    },
];

module.exports = {
    event: 'pre',
    rule: 'Never skip the git hooks, never force-push, never name Claude as an author (CLAUDE.md, "Working rules")',
    check: (command) => RULES.find(({ refuse }) => refuse(command))?.message,
};
