# TASK-DB-0173: the Journal as an image grid

**Goal.** Owner, 2026-11-30, on the live Journal (relayed by the command-center session): it "looks exactly like old blog section instead of having a lot of images like the home portfolio section", and "Yes, generate covers". Build the Journal list as the home portfolio's staggered image grid from the session's board mock (`board/journal-mock.html`): big pictures alternating left and right, a condensed caps title and a plain date under each, no meta lines, the same tabs; posts without a picture as plain rows under "More events". Covers for the 42 Design Bakery posts without one come from #272's `journal-covers.mjs`. PR with 1440 and 390 screenshots once the covers are attached; do not merge.

**Done.** `JournalPage`: "JOUR*nal*" title, body-font tabs, a 12-column grid repeating four tiles (wide 4:3, tall 3:4, square, offset 16:10; one column on phones) with a condensed caps title and "Nov 30, 2026" under each picture, rising in on scroll; posts without a picture as rows of a short date and a title under "More events / news / articles" (no heading when nothing has a picture). Month grouping removed (`groupByMonth`).

**Evidence (before merge).** tsc, typecheck, eslint, `test:project-posts`, `test:homepage-content` pass. Layout checked at 1440 and 390 px against the live read API before the covers (14 events with pictures), session notes folder `journal-image-grid/`.

**Not done.** The covers: running `journal-covers.mjs` on the VPS waits for the owner's own go in this session. Then screenshots with covers and the PR.

### 2026-11-30 21:26:16 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["The 42 covers wait for the owner's own go to run #272's journal-covers.mjs on the VPS."],"changed":["JournalPage, journal.css, latestFeed (groupByMonth removed), tests, routes doc, task file, CURRENT"],"completed":["Journal image grid from the board mock: staggered tiles with caps title and plain date, plain rows under More events, body-font tabs"],"decisions":["no new decisions"],"evidence":["tsc, typecheck, eslint, test:project-posts, test:homepage-content pass; layout at 1440 and 390 px against live data before covers."],"evidence_class":"observed","next_action":"After the covers are attached: screenshots at 1440 and 390, open the PR, send the link; do not merge.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0173","timestamp":"2026-11-30T21:26:16Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"d01418a67f26ac142f60fb84a7469bae5ef46bbcbe4d32e093f63cae89715b3b","request_id":"472b0f783f0a4521b99e0d70b0e00a27","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0173"} -->

Completed:
- Journal image grid from the board mock: staggered tiles with caps title and plain date, plain rows under More events, body-font tabs

Evidence:
- tsc, typecheck, eslint, test:project-posts, test:homepage-content pass; layout at 1440 and 390 px against live data before covers.

Decisions:
- no new decisions

Changed:
- JournalPage, journal.css, latestFeed (groupByMonth removed), tests, routes doc, task file, CURRENT

Blocked/uncertain:
- The 42 covers wait for the owner's own go to run #272's journal-covers.mjs on the VPS.

Next:
- After the covers are attached: screenshots at 1440 and 390, open the PR, send the link; do not merge.
