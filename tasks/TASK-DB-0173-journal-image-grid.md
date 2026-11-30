# TASK-DB-0173: the Journal as an image grid

**Goal.** Owner, 2026-11-30, on the live Journal (relayed by the command-center session): it "looks exactly like old blog section instead of having a lot of images like the home portfolio section", and "Yes, generate covers". Build the Journal list as the home portfolio's staggered image grid from the session's board mock (`board/journal-mock.html`): big pictures alternating left and right, a condensed caps title and a plain date under each, no meta lines, the same tabs; posts without a picture as plain rows under "More events". Covers for the 42 Design Bakery posts without one come from #272's `journal-covers.mjs`. PR with 1440 and 390 screenshots once the covers are attached; do not merge.

**Done.** `JournalPage`: "JOUR*nal*" title, body-font tabs, a 12-column grid repeating four tiles (wide 4:3, tall 3:4, square, offset 16:10; one column on phones) with a condensed caps title and "Nov 30, 2026" under each picture, rising in on scroll; posts without a picture as rows of a short date and a title under "More events / news / articles" (no heading when nothing has a picture). Month grouping removed (`groupByMonth`).

**Evidence (before merge).** tsc, typecheck, eslint, `test:project-posts`, `test:homepage-content` pass. Layout checked at 1440 and 390 px against the live read API before the covers (14 events with pictures), session notes folder `journal-image-grid/`.

**Not done.** The covers: running `journal-covers.mjs` on the VPS waits for the owner's own go in this session. Then screenshots with covers and the PR.
