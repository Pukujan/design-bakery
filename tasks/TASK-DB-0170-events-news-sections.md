# TASK-DB-0170: Events and News sections, and command-center articles in Writing

**Goal.** Owner, 2026-11-30 (relayed by the command-center session): split posts into Events, News and Articles sections on every site, "Yes, add them"; on design-bakery.com everything shows up. Design Bakery's own blog stays; command-center `article` posts join the Writing list; Events and News get their own sections, linked from the nav and the homepage's Latest strip. Article pages render long bodies: paragraphs, quotes and a sources list. The read API is adding `?kind=`; until then the site filters on `kind` itself.

**Done.**
- API (`backend/src/commandCenter/projectPosts.ts`): each post now carries `kind`, `slug`, `body`, `links` (absolute only) and `label`; `news` and `article` are types (News, Article).
- Sections (`frontend/src/app/lib/latestFeed.ts` `sectionOf`): `event` → Events; `news`, `story`, `update`, `goal` → News; `article` → Writing; `partner` cross-posts nowhere.
- `/events`, `/news` (`SectionPage.tsx`): the writing index's numbered rows; an event shows its label beside the project. "Nothing yet." while empty.
- `/blogs`: articles share the numbered list with the blog's posts, newest first, under All.
- `/posts/:project/:slug` (`ProjectPostPage.tsx`) for posts with no page on their own site: kicker, title, summary with linked names, picture, markdown body through the site's `Article` (paragraphs, quotes, lists; set without the flow-around-the-backdrop effect, which overlapped wrapped lines), then numbered sources from the post's links.
- Nav: Work, About, Writing, Events, News, Research, Contact. Under 760 px the links wrap to a second right-aligned line beside the logo (no menu). The Latest strip links Events, News and Explore. SEO entries, sitemap and the copilot's page list include `/events` and `/news`.

**Evidence (before merge).** `test:project-posts` (sections, links, new fields), `test:homepage-content` (nav, routes, strip links), og-routing, copilot tools, typecheck, eslint, backend tsc and orphans pass; studio-kit check-bloat run (the section pages' kicker and search removed; the Writing search and the Latest kicker were already on the site). Screenshots at 1440 and 390 px of `/`, the strip, `/events`, `/news`, a post page and `/blogs`, with real command-center draft rows through the reader on a local preview, in the session notes folder.

**Not done.** No command-center post is published yet and content.design-bakery.com did not answer on 2026-11-30, so the live sections read "Nothing yet." until both change. The `?kind=` filter is not used (the site filters itself). Upcoming events sort first in the strip because they carry the latest dates.

### 2026-11-30 13:36:48 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["No command-center post is published and content.design-bakery.com is not answering yet, so the live sections are empty."],"changed":["projectPosts reader fields, latestFeed sections, SectionPage, ProjectPostRow, ProjectPostPage, BlogListPage, nav and strip, SEO, sitemap, copilot pages, tests, routes and env docs"],"completed":["Events and News pages, articles in Writing, /posts/<project>/<slug> post page with sources, seven-link nav wrapping on phones, strip links"],"decisions":["no new decisions"],"evidence":["test:project-posts, test:homepage-content, og-routing, copilot tools, typecheck, eslint, backend tsc, orphans pass; check-bloat findings fixed; screenshots at 1440 and 390 px with real draft rows."],"evidence_class":"observed","next_action":"Merge on green per AGENTS.md, check the deploy on www at phone and desktop width.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0170","timestamp":"2026-11-30T13:36:48Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"b337a9108e5d3015c001c26e02a485fa5c9a83a37864b9de99e2972dc6846db8","request_id":"1cdc14b1a7af4fc09e1a4dd395549aea","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0170"} -->

Completed:
- Events and News pages, articles in Writing, /posts/<project>/<slug> post page with sources, seven-link nav wrapping on phones, strip links

Evidence:
- test:project-posts, test:homepage-content, og-routing, copilot tools, typecheck, eslint, backend tsc, orphans pass; check-bloat findings fixed; screenshots at 1440 and 390 px with real draft rows.

Decisions:
- no new decisions

Changed:
- projectPosts reader fields, latestFeed sections, SectionPage, ProjectPostRow, ProjectPostPage, BlogListPage, nav and strip, SEO, sitemap, copilot pages, tests, routes and env docs

Blocked/uncertain:
- No command-center post is published and content.design-bakery.com is not answering yet, so the live sections are empty.

Next:
- Merge on green per AGENTS.md, check the deploy on www at phone and desktop width.
