# TASK-DB-0170: the Journal, the command-center feed in its own section

**Goal.** Owner, 2026-11-30 (relayed by the command-center session): split posts into Events, News and Articles on every site ("Yes, add them"). Then a correction: don't merge them into Writing, "my blog is more related to personal blog, the one we are after is more for openess, commuty making our brand alive". So Writing stays the owner's personal blog, untouched, and a separate community section holds the command-center feed: events attended and won, people met, industry news, roundups. Linked from the nav and the homepage's Latest strip; article pages render long bodies with quotes and sources; the owner sees it before it ships.

**Name.** Journal: plain, and already the Design Bakery board's name for this page (`/journal`, in the top bar between Research and Contact, command-center `boards/design-bakery`, brand sheet "Components").

**Done.**
- API (`backend/src/commandCenter/projectPosts.ts`): each post carries `kind`, `slug`, `body`, `links` (absolute only) and `label`; `news` and `article` are types (News, Article).
- `/journal` (`modules/journal/JournalPage.tsx`): three tabs in Writing's text-topic style with counts, Events (`event`, with its label: an award or when it is), News (`news`, `story`, `update`, `goal`) and Articles (`article`), over the writing index's numbered rows. The tab lives in the address (`?tab=news`); with none asked for, the first tab with posts opens; "Nothing yet." for an empty tab. Partner cross-posts are not shown. (The command-center session asked for tabs after a first stacked version.)
- `/journal/:project/:slug` (`JournalPostPage.tsx`) for posts with no page on their own site: kicker, title, summary with linked names, picture, markdown body through the site's `Article` (paragraphs, quotes, lists; set without the flow-around-the-backdrop effect, which overlapped wrapped lines), then numbered sources from the post's links.
- Writing (`/blogs`) is back to the blog only (as before TASK-DB-0168's project rows).
- Nav: Work, About, Writing, Research, Journal, Contact; under 760 px the links wrap to a second right-aligned line beside the logo (no menu). The Latest strip links Writing and Journal. SEO entry, sitemap and the copilot's page list include `/journal`.

- Story content (conventions settled with the command center, 2026-11-30): `frontend/src/app/lib/journalBody.ts` splits a body into markdown, pull quotes (`> text — Name, Role`), photos and galleries (`![caption · credit](url)`, consecutive lines) and the stats band (`:::stats value | label ;; … :::`); `JournalBlocks.tsx` renders them, plus talk cards (links with `role: "talk"`, speaker, title, frame) and the other links as sources; links to `/journal/...` read as in-site links. The API resolves `/_site/` pictures to the command center's host, points Octo's `/latest/<slug>` links at their Journal pages, passes `image_caption`, and shows a post cross-posted to several sites once (same kind, date and title; the Design Bakery copy wins).
- Story-page board (studio-ux): directions for the event page (the command-center session's full-bleed mock, a fact sheet, a poster) and an article page from the October draft, in the session notes folder `journal-story-board/`. The layout waits for the owner's pick.

- Story layouts (owner's picks, 2026-11-30: "mock looks good" for the command-center session's GISMO mock): `journal/story/EventStory.tsx` (full-bleed photo with a slow zoom, kicker with date and venue, title with its lime serif `*word*`, the result on a lime rule, photo credit; who was there from `mentions` with initials, role and organisation; the body's blocks with `##` as section heads and lists as numbered build rows; the `:::card` winner card; previous and next; the call to action), `ArticleStory.tsx` (the board's article page: claim, wide picture, section list from `##`, the Journal posts it cites) and `NewsStory.tsx` (the fact sheet) for news, stories, updates and goals. Reading progress bar, scroll reveals; still with reduced motion. (The `venue`, mention role and organisation, and `:::card` conventions were dropped with the owner's correction: date, place and people live in the prose.)

- Owner's correction, 2026-11-30, on the mono meta lines ("they look like ai written garbage and over explaination and tool tip written font"): story pages carry no mono or uppercase label text. The event hero is the photo and the headline only; date, place and people live in the prose; no section labels or counts, no people strip, no captions as stamps, no "previous" labels (an arrow and the title), no label over the call to action. `##` headings are real display headings (`*word*` in lime serif); lists are plain two-column rows; stats labels are short, sentence case, body font. Photo credits come out of the pictures into one plain line at the end ("Top photo by Kristin Scholten.", `creditLine` in `lib/journalBody.ts`). A pull quote keeps its speaker's name in small body type.

**Evidence (before merge).** `test:project-posts` (parts, links, new fields), `test:homepage-content` (nav, routes, strip links, Writing reads no project posts), og-routing, copilot tools, typecheck, eslint, backend tsc and orphans pass; studio-kit check-bloat clean on `modules/journal`. Screenshots at 1440 and 390 px of `/journal` and its News and Articles tabs, a Journal post, the strip and `/blogs`, with real command-center draft rows through the reader on a local preview, in the session notes folder.

**Not done.** Waiting for the owner's look before merge. No command-center post is published and content.design-bakery.com did not answer on 2026-11-30, so the live Journal reads "Nothing yet." until both change. The read API's `?kind=` filter is not used (the site splits on `kind` itself). Upcoming events sort first in the strip because they carry the latest dates.

### 2026-11-30 13:41:20 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["The owner sees the Journal before it ships; no command-center post is published yet."],"changed":["modules/journal (page, row, post page, css), BlogListPage restored, latestFeed parts and links, nav, strip, stage, SEO, sitemap, copilot pages, tests, routes and env docs"],"completed":["Reworked per the owner's correction: Writing back to the blog only; /journal with Events, News and Articles; post pages at /journal/<project>/<slug>; nav Journal in place of Events and News; strip links Writing and Journal"],"decisions":["no new decisions"],"evidence":["test:project-posts, test:homepage-content (Writing reads no project posts), og-routing, copilot tools, typecheck, eslint, backend tsc, orphans pass; check-bloat clean; screenshots at 1440 and 390 px."],"evidence_class":"observed","next_action":"Owner looks at the Journal screenshots; on their yes merge PR #273 and check /journal and the nav on www at both widths.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0170","timestamp":"2026-11-30T13:41:20Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"71adbcfc48b03bad069605fe9d653f1f908c140e5ac8357cea17eff6d8a237d4","request_id":"8288444f9b0148db977ee629d4fc4235","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0170"} -->

Completed:
- Reworked per the owner's correction: Writing back to the blog only; /journal with Events, News and Articles; post pages at /journal/<project>/<slug>; nav Journal in place of Events and News; strip links Writing and Journal

Evidence:
- test:project-posts, test:homepage-content (Writing reads no project posts), og-routing, copilot tools, typecheck, eslint, backend tsc, orphans pass; check-bloat clean; screenshots at 1440 and 390 px.

Decisions:
- no new decisions

Changed:
- modules/journal (page, row, post page, css), BlogListPage restored, latestFeed parts and links, nav, strip, stage, SEO, sitemap, copilot pages, tests, routes and env docs

Blocked/uncertain:
- The owner sees the Journal before it ships; no command-center post is published yet.

Next:
- Owner looks at the Journal screenshots; on their yes merge PR #273 and check /journal and the nav on www at both widths.

### 2026-11-30 13:45:01 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["The owner sees the Journal before it ships."],"changed":["JournalPage.tsx, journal.css, JournalPostPage back link, projectPosts (unused hook removed), homepage test, task file"],"completed":["Journal parts became three tabs (Events, News, Articles) with counts, tab in the address; post back links open their tab"],"decisions":["no new decisions"],"evidence":["test:homepage-content (three tabs, tab in address), test:project-posts, typecheck, eslint, orphans pass; check-bloat clean; screenshots at 1440 and 390 px of each tab."],"evidence_class":"observed","next_action":"Owner looks at the Journal screenshots; on their yes merge PR #273 and check /journal on www at both widths.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0170","timestamp":"2026-11-30T13:45:01Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"7798e31ebcfd68138777e07f9825e8622ed7560b09ad0669f909da0394ef699e","request_id":"509e2effe5834579984b6acf3dd47895","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0170"} -->

Completed:
- Journal parts became three tabs (Events, News, Articles) with counts, tab in the address; post back links open their tab

Evidence:
- test:homepage-content (three tabs, tab in address), test:project-posts, typecheck, eslint, orphans pass; check-bloat clean; screenshots at 1440 and 390 px of each tab.

Decisions:
- no new decisions

Changed:
- JournalPage.tsx, journal.css, JournalPostPage back link, projectPosts (unused hook removed), homepage test, task file

Blocked/uncertain:
- The owner sees the Journal before it ships.

Next:
- Owner looks at the Journal screenshots; on their yes merge PR #273 and check /journal on www at both widths.

### 2026-11-30 15:06:14 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["The story layout waits for the owner's pick on the board; Octo's GISMO copy has another title, so it still shows twice until the read API sends the moment."],"changed":["lib/journalBody.ts, journal/JournalBlocks.tsx, JournalPostPage, journal.css, projectPosts reader, latestFeed and projectPosts types, tests, task file"],"completed":["Story content blocks to the shared conventions (quotes, galleries, stats, talk cards, sources, in-site links); API resolves pictures and Octo links, passes captions, merges cross-posts; story-page board with four directions"],"decisions":["no new decisions"],"evidence":["test:project-posts (parser, resolver, talk links, dedupe), test:homepage-content, typecheck, eslint, backend tsc, orphans pass; check-bloat clean; live preview against content.design-bakery.com at 1440 and 390 px."],"evidence_class":"observed","next_action":"Build the story direction the owner picks; then merge PR #273 on their yes and check /journal on www.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0170","timestamp":"2026-11-30T15:06:14Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"7db5eae48c9fbef6f961bb18131b4b1822172cf75cf1e707888596e4bc30fbc1","request_id":"edafdbea24da4413a9e13fcff95f9ab8","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0170"} -->

Completed:
- Story content blocks to the shared conventions (quotes, galleries, stats, talk cards, sources, in-site links); API resolves pictures and Octo links, passes captions, merges cross-posts; story-page board with four directions

Evidence:
- test:project-posts (parser, resolver, talk links, dedupe), test:homepage-content, typecheck, eslint, backend tsc, orphans pass; check-bloat clean; live preview against content.design-bakery.com at 1440 and 390 px.

Decisions:
- no new decisions

Changed:
- lib/journalBody.ts, journal/JournalBlocks.tsx, JournalPostPage, journal.css, projectPosts reader, latestFeed and projectPosts types, tests, task file

Blocked/uncertain:
- The story layout waits for the owner's pick on the board; Octo's GISMO copy has another title, so it still shows twice until the read API sends the moment.

Next:
- Build the story direction the owner picks; then merge PR #273 on their yes and check /journal on www.

### 2026-11-30 15:17:54 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["Live posts don't use the conventions yet (the command-center session is rewriting them); the owner sees the screenshots before merge."],"changed":["journal/story (EventStory, ArticleStory, NewsStory, StoryParts, story.css), JournalBlocks, JournalPostPage, journalBody, projectPosts reader, tests, routes doc, task file"],"completed":["Story layouts by kind: event from the owner-picked GISMO mock, article from the board's article page, news from the fact sheet; card block, accent words, venue and mention roles"],"decisions":["no new decisions"],"evidence":["test:project-posts, test:homepage-content, typecheck, eslint, orphans pass; check-bloat clean; screenshots at 1440 and 390 px against live content.design-bakery.com plus a layout preview of the mock's own content in the conventions."],"evidence_class":"observed","next_action":"Owner looks at the story screenshots; on their yes merge PR #273 and check a story on www at both widths.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0170","timestamp":"2026-11-30T15:17:54Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"cf767d69ace05e1523e77c1b3a668261f59943d9555a6274c7bf7a611a8103af","request_id":"48b2b84516d84a73b904cc8d05a1eb97","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0170"} -->

Completed:
- Story layouts by kind: event from the owner-picked GISMO mock, article from the board's article page, news from the fact sheet; card block, accent words, venue and mention roles

Evidence:
- test:project-posts, test:homepage-content, typecheck, eslint, orphans pass; check-bloat clean; screenshots at 1440 and 390 px against live content.design-bakery.com plus a layout preview of the mock's own content in the conventions.

Decisions:
- no new decisions

Changed:
- journal/story (EventStory, ArticleStory, NewsStory, StoryParts, story.css), JournalBlocks, JournalPostPage, journalBody, projectPosts reader, tests, routes doc, task file

Blocked/uncertain:
- Live posts don't use the conventions yet (the command-center session is rewriting them); the owner sees the screenshots before merge.

Next:
- Owner looks at the story screenshots; on their yes merge PR #273 and check a story on www at both widths.

### 2026-11-30 15:23:08 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["The site-wide top bar is still mono uppercase; changing it touches every page and waits for the owner."],"changed":["journal/story (EventStory, ArticleStory, NewsStory, StoryParts, story.css), JournalBlocks, journal.css, JournalPostPage, journalBody (creditLine), tests, task file"],"completed":["Story pages without label text per the owner's correction: photo-and-headline hero, prose for date, place and people, real headings, plain rows and stats labels, one credit line"],"decisions":["no new decisions"],"evidence":["test:project-posts (credit line), test:homepage-content, typecheck, eslint, orphans pass; check-bloat clean; no lab-mono in the story code; screenshots at 1440 and 390 px against live content plus the revised mock's content."],"evidence_class":"observed","next_action":"Owner looks at the story screenshots; on their yes merge PR #273 and check a story on www at both widths.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0170","timestamp":"2026-11-30T15:23:08Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"712bed426f9246d1e3c423db145f93b5dfeb1417871bed2c9d10ec84d3b96de4","request_id":"1fff233e753d42068da16a65e7a81104","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0170"} -->

Completed:
- Story pages without label text per the owner's correction: photo-and-headline hero, prose for date, place and people, real headings, plain rows and stats labels, one credit line

Evidence:
- test:project-posts (credit line), test:homepage-content, typecheck, eslint, orphans pass; check-bloat clean; no lab-mono in the story code; screenshots at 1440 and 390 px against live content plus the revised mock's content.

Decisions:
- no new decisions

Changed:
- journal/story (EventStory, ArticleStory, NewsStory, StoryParts, story.css), JournalBlocks, journal.css, JournalPostPage, journalBody (creditLine), tests, task file

Blocked/uncertain:
- The site-wide top bar is still mono uppercase; changing it touches every page and waits for the owner.

Next:
- Owner looks at the story screenshots; on their yes merge PR #273 and check a story on www at both widths.

### 2026-11-30 15:24:18 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["Owner's look at the story screenshots; the top bar font and the quote name are with the owner."],"changed":["journalBody, JournalBlocks, journal.css, projectPosts reader and types, NewsStory, tests, task file"],"completed":["Dropped the venue field, mention role and organisation, and the :::card block, per the owner's correction"],"decisions":["no new decisions"],"evidence":["backend tsc, frontend typecheck, eslint, test:project-posts, test:homepage-content, orphans pass."],"evidence_class":"observed","next_action":"On the owner's yes merge PR #273 and check a story on www at both widths.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0170","timestamp":"2026-11-30T15:24:18Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"9f58405bcff6de2822a54f850d73b043feba8a68db2ebc746b0d99b35a869585","request_id":"be2931ae329646c296e73a672d5dde56","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0170"} -->

Completed:
- Dropped the venue field, mention role and organisation, and the :::card block, per the owner's correction

Evidence:
- backend tsc, frontend typecheck, eslint, test:project-posts, test:homepage-content, orphans pass.

Decisions:
- no new decisions

Changed:
- journalBody, JournalBlocks, journal.css, projectPosts reader and types, NewsStory, tests, task file

Blocked/uncertain:
- Owner's look at the story screenshots; the top bar font and the quote name are with the owner.

Next:
- On the owner's yes merge PR #273 and check a story on www at both widths.
