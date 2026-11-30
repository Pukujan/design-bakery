# TASK-DB-0172: Journal lists as plain rows

**Goal.** Owner, 2026-11-30 (relayed by the command-center session): "Yes, strip them", about the small uppercase meta lines on every Journal list row ("NYC MAP AGENT · EVENT", "OCTO · WED, JAN 27 · 6:30 PM ET", "3percentclub · near NYU", "GISMO · Spritzenhaus 33, Brooklyn"), the mono month labels and the row numbers. A row is the title plus at most a plain sentence-case date, no "a · b" separators, no project, kind or venue lines; month grouping as a plain heading; the tabs in the body font. PR for the owner; do not merge.

**Done.** `JournalRow` is a plain date ("Jan 27", day-precise posts only) and the title, the whole row a link; `JournalPage` groups each tab under plain month headings ("January 2027", undated posts last under "Not dated") and drops the tab counts. `shortDate` and `groupByMonth` in `frontend/src/app/lib/latestFeed.ts`. The unused summary-with-linked-names pieces (`MentionText`, `linkMentions`) and their writing.css rules are gone.

- Fixes from the command-center session's review: titles are plain text (FlowText pushed a title near the backdrop body out of the title column), and the tabs hold only their kind: `event` → Events, `news` → News, `article` and `story` → Articles; goals, updates and partner posts are in no tab and not in the homepage Latest strip. A story opens in the article layout. Live counts: Events 65, News 10, Articles 10.

**Evidence (before merge).** `test:project-posts` (short date, month groups), `test:homepage-content` (no mono in the Journal list), backend tsc, typecheck, eslint, orphans pass; check-bloat clean. Before and after screenshots of the Events, News and Articles tabs at 1440 and 390 px against the live read API, in the session notes folder `journal-plain-rows/`.

**Not done.** Merge waits for the owner. The site-wide top bar and the homepage Latest strip's tag and type lines still use the mono style (not Journal lists).

### 2026-11-30 19:55:50 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["Merge waits for the owner."],"changed":["JournalRow, JournalPage, journal.css, writing.css, latestFeed (shortDate, groupByMonth), tests, routes doc, task file, CURRENT"],"completed":["Journal list rows are a plain date and the title under plain month headings; no mono, labels, numbers, venue lines or counts"],"decisions":["no new decisions"],"evidence":["test:project-posts, test:homepage-content, tsc, typecheck, eslint, orphans pass; check-bloat clean; before/after of all three tabs at 1440 and 390 px against live data."],"evidence_class":"observed","next_action":"Owner looks at the before/after; on their yes merge and check /journal on www.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0172","timestamp":"2026-11-30T19:55:50Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"28b47caaa89e24188bac0b5235594cae48cf981e220889105fe27324cf76c8d1","request_id":"b4a57aec02644abe9bc3236c4da04ceb","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0172"} -->

Completed:
- Journal list rows are a plain date and the title under plain month headings; no mono, labels, numbers, venue lines or counts

Evidence:
- test:project-posts, test:homepage-content, tsc, typecheck, eslint, orphans pass; check-bloat clean; before/after of all three tabs at 1440 and 390 px against live data.

Decisions:
- no new decisions

Changed:
- JournalRow, JournalPage, journal.css, writing.css, latestFeed (shortDate, groupByMonth), tests, routes doc, task file, CURRENT

Blocked/uncertain:
- Merge waits for the owner.

Next:
- Owner looks at the before/after; on their yes merge and check /journal on www.

### 2026-11-30 19:59:54 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["Merge waits for the owner."],"changed":["JournalRow, latestFeed sectionOf, LabLatest, JournalPostPage, tests, routes doc, task file"],"completed":["Review fixes: titles in one column (no FlowText in rows); News only news, Articles articles and stories, goals/updates/partners in no tab or strip; stories in the article layout"],"decisions":["no new decisions"],"evidence":["tsc, typecheck, eslint, test:project-posts, test:homepage-content, orphans pass; check-bloat clean; re-shot all three tabs at 1440 and 390 px (Events 65, News 10, Articles 10)."],"evidence_class":"observed","next_action":"Owner looks; on their yes merge PR #275 and check /journal on www.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0172","timestamp":"2026-11-30T19:59:54Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"da5bf136860efe6877af3a31eeb328039a17faad828112d180636b3070217af2","request_id":"70e5d49cd5e04502badcfb1b04e21971","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0172"} -->

Completed:
- Review fixes: titles in one column (no FlowText in rows); News only news, Articles articles and stories, goals/updates/partners in no tab or strip; stories in the article layout

Evidence:
- tsc, typecheck, eslint, test:project-posts, test:homepage-content, orphans pass; check-bloat clean; re-shot all three tabs at 1440 and 390 px (Events 65, News 10, Articles 10).

Decisions:
- no new decisions

Changed:
- JournalRow, latestFeed sectionOf, LabLatest, JournalPostPage, tests, routes doc, task file

Blocked/uncertain:
- Merge waits for the owner.

Next:
- Owner looks; on their yes merge PR #275 and check /journal on www.
