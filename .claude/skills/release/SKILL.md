---
name: release
description: (Projects made from the Setup; the Setup itself has no dev branch.) Use when the owner asks for a release or a pull request from dev to main — checks, opens the PR in the owner's format, and syncs the branches after they merge.
---

# Release: a pull request from `dev` to `main`

`main` is what is live and changes only through this pull request (the project's `CLAUDE.md`, "Branches").

1. **Only on the owner's word**, like a push.
2. **Check before opening:**
   - on `dev`, everything that belongs in the release committed and pushed (`git status`, `git log origin/dev..dev`);
     temporary local setup stays out;
   - testing level 3 ran on this exact code (`testing-level` skill); if not, run it first or say so in the PR.
3. **Open it:** `gh pr create --base main --head dev --title "<what changes for people>" --body-file -` with a heredoc.
   The body, plain and short:
   - `## What changes`: grouped by what people notice (bugs fixed, new behaviour, layout), then tests, then rules/docs.
   - `## Checked`: what ran, with numbers (lint, unit tests and coverage, E2E passed/failed and why).
   - `## Not covered`: what is not verified yet.
   No Claude author lines and no "Generated with Claude Code" (CLAUDE.md, "Working rules"; the git hook refuses them).
   Give the owner the link.
4. **Never merge it** unless the owner says so.
5. **After the owner merges:** `git fetch`, fast-forward local `main` and `dev` to `origin/main`
   (`git merge --ff-only origin/main` on each); push `dev` only when the owner asks.
