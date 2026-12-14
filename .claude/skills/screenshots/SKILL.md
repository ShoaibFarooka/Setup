---
name: screenshots
description: Use after a visible UI change, when a screenshot test fails, or when adding a page, menu or dialog to the screenshot tests — update only what changed and look at every image.
---

# Screenshots (`client/e2e/visual.spec.js`)

1. **A failing screenshot:** open the expected, actual and diff images in `client/test-results/<test>/`. An unintended
   difference is a bug: fix the cause, never update to hide it. A difference that comes and goes (a test that passes
   alone) is the test's instability: fix it (fixed data, a fixed scroll position, `dialogOpen()` before a dialog's
   picture), then update.
2. **After an intended change:** update only the changed pages:
   `npx playwright test e2e/visual.spec.js -g "<page>" --update-snapshots` (every project, or `--project=<name>`).
   `npm run e2e:update` redoes all of them: only for shared changes.
3. **Look at every new or changed image** (the hook lists them after an update; `git status client/e2e/__screenshots__`
   too): open each with the file tool, in light and dark and Arabic where they exist, at every size and on the
   iPhone. Check overlaps, clipped or wrapping text, contrast, alignment, the page fitting the screen.
4. **A new page, menu or dialog:** add it to `e2e/pages.js` (pages) or the dialog tests in `visual.spec.js`; values that
   change between runs get `data-varies` (client `CLAUDE.md`, "`PAGES` entries").
5. **Report** which screenshots were looked at and what was found; never say done before looking.
