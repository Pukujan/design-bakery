# TASK-DB-0171: the Journal shows a cross-posted event once

**Goal.** Relayed by the command-center session, 2026-11-30, after #273 went live and 92 drafts were published: design-bakery.com/journal listed the same event several times, because cross-posts come back once per site with their own titles (GISMO three times: "Best Overall at the GISMO NYC GeoAI Hackathon", "NYC Map Agent at the GISMO GeoAI Hackathon", "Best Overall at GISMO"; Take2, bilt.me and others twice). Command-center #15 added each post's `moment` slug to the read API. Merge by moment, prefer Design Bakery's copy, fall back to title and date, keep a recurring event's dates apart. PR for the owner; do not merge.

**Found (live read API, 140 posts, 115 with a moment).** Copies of one moment share kind and date. One moment holds two different articles (`black-october`: Design Bakery's "What October taught a studio that builds with agents" and Octo's "Black October: the month AI keys became the target"). BetaNYC Jelly Session has no moment and two dates.

**Done.** The reader passes `moment`; `crossPostKey` in `backend/src/commandCenter/projectPosts.ts` keys a copy by moment, kind and date (an article also by title), or by kind, date and title without a moment; `dedupeProjectPosts` keeps the copy from the first project in `COMMAND_CENTER_PROJECTS` (design-bakery first).

**Evidence (before merge).** Against the live read API through the site's reader: Events 74 → 65, News 18 → 16, Articles 2 → 2; GISMO, Take2, bilt.me and Spooky Civic once each (the Design Bakery copy), Hermes and Swarm Studio once, BetaNYC on both dates, both October articles kept. `test:project-posts` (moment merge, recurring dates, two articles on one moment, malformed moment), `test:homepage-content`, backend tsc, typecheck, eslint, orphans pass. Before and after screenshots of /journal at 1440 and 390 px in the session notes folder `journal-merge-by-moment/`.

**Not done.** Merge waits for the owner.

### 2026-11-30 18:13:24 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["Merge waits for the owner."],"changed":["backend/src/commandCenter/projectPosts.ts, frontend latestFeed and projectPosts types, test-project-posts, env doc, task file, CURRENT"],"completed":["Cross-posts merged by moment, kind and date (articles also by title), Design Bakery copy first; title and date fallback"],"decisions":["no new decisions"],"evidence":["Live: Events 74 to 65, News 18 to 16; GISMO, Take2, bilt.me once; BetaNYC both dates; both October articles. Tests, tsc, typecheck, eslint, orphans pass."],"evidence_class":"observed","next_action":"Owner looks at the before/after screenshots; on their yes merge and check /journal on www.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0171","timestamp":"2026-11-30T18:13:24Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"a23826425dc3701636eca949f5848329ec5c8bf2715fbe305ac6cfdcf25724d7","request_id":"96655bca13564de1a9fab1cf7d2d6197","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0171"} -->

Completed:
- Cross-posts merged by moment, kind and date (articles also by title), Design Bakery copy first; title and date fallback

Evidence:
- Live: Events 74 to 65, News 18 to 16; GISMO, Take2, bilt.me once; BetaNYC both dates; both October articles. Tests, tsc, typecheck, eslint, orphans pass.

Decisions:
- no new decisions

Changed:
- backend/src/commandCenter/projectPosts.ts, frontend latestFeed and projectPosts types, test-project-posts, env doc, task file, CURRENT

Blocked/uncertain:
- Merge waits for the owner.

Next:
- Owner looks at the before/after screenshots; on their yes merge and check /journal on www.
