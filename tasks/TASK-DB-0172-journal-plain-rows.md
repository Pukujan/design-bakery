# TASK-DB-0172: Journal lists as plain rows

**Goal.** Owner, 2026-11-30 (relayed by the command-center session): "Yes, strip them", about the small uppercase meta lines on every Journal list row ("NYC MAP AGENT · EVENT", "OCTO · WED, JAN 27 · 6:30 PM ET", "3percentclub · near NYU", "GISMO · Spritzenhaus 33, Brooklyn"), the mono month labels and the row numbers. A row is the title plus at most a plain sentence-case date, no "a · b" separators, no project, kind or venue lines; month grouping as a plain heading; the tabs in the body font. PR for the owner; do not merge.

**Done.** `JournalRow` is a plain date ("Jan 27", day-precise posts only) and the title, the whole row a link; `JournalPage` groups each tab under plain month headings ("January 2027", undated posts last under "Not dated") and drops the tab counts. `shortDate` and `groupByMonth` in `frontend/src/app/lib/latestFeed.ts`. The unused summary-with-linked-names pieces (`MentionText`, `linkMentions`) and their writing.css rules are gone.

**Evidence (before merge).** `test:project-posts` (short date, month groups), `test:homepage-content` (no mono in the Journal list), backend tsc, typecheck, eslint, orphans pass; check-bloat clean. Before and after screenshots of the Events, News and Articles tabs at 1440 and 390 px against the live read API, in the session notes folder `journal-plain-rows/`.

**Not done.** Merge waits for the owner. The site-wide top bar and the homepage Latest strip's tag and type lines still use the mono style (not Journal lists).
