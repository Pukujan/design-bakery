# TASK-DB-0168: /about page, a Latest strip on the homepage, and project posts on /blogs

**Goal.** Owner, 2026-11-29 (relayed by the command-center session): every project's homepage should look and move like obvious.com, and Design Bakery stays a portfolio at the top. Add three things without changing the portfolio look or `/admin`:
1. `/about`: the about text `/admin` already edits (`about-content`, `EngineeringAboutEditor`), moved off the homepage; "About" in the nav.
2. A Latest strip near the bottom of the homepage, after the portfolio, styled after obvious.com's Ideas section: about five cards with a project or category tag, a type and a title, and an Explore link to `/blogs`. It mixes this site's `blog_posts` with the owner's project posts from the command center; a project card opens the post on that project's own site.
3. `/blogs` also lists the command-center project posts, tagged by project. The blog, its categories and `/admin` editing stay as they are.

Left alone: the portfolio, case studies, `/work`, `/lab`, `/research`, Community & Advisory.

**Done.**
- `/about` (`modules/lab/LabAboutPage.tsx`) renders `LabAbout` with an `h1`; the homepage no longer does. `LabBar` links About. `ABOUT_PAGE_SEO` canonical is `/about`; `/about` is in the sitemap. The copilot's page list, tool and follow-up prompts and the legal case study nav point at `/about` instead of `/#about`.
- Homepage: `LabLatest` after Experience. Three staggered columns of cards (two on tablets, one on phones): picture or the tag set large, the tag on a slab, a mono type line, the title. Fades up once on view, none with reduced motion. Hidden when there is nothing to show.
- `frontend/src/app/lib/latestFeed.ts` `mergeFeed`: newest first, five cards, and at least two of each kind when both exist.
- API: `backend/src/commandCenter/projectPosts.ts` reads `GET <COMMAND_CENTER_API_URL>/api/sites/<project>/posts` for each project (default octo, nyc-map-agent, owlswift), with an optional Bearer key, 4 s timeout, 60 s cache and the last good answer when a project fails; served at `GET /api/public/project-posts`. Type is the post's kind (Story, Event, Goal, Update, Partner); `label` is not used because it means a prize, a time or a tag depending on the site. `COMMAND_CENTER_SITE_URLS` gives each project's link, with `{slug}` / `{id}` (the command center's migration 0008 gives posts slugs, `/latest/<slug>` on Octo).
- Frontend `lib/projectPosts.ts`: one typed fetch per page load, empty on no API or any error.
- `/blogs`: under All, "From the projects" rows after the blog's rows, same layout, project and type in the accent colour, opening in a new tab; the search covers them.
- Narrow phones: the nav gap tightens under 400 px so Contact stays on screen with five links.
- 2026-11-30, the command center's read API host was decided (`https://content.design-bakery.com`, no key, published posts and consented fields only): it is the default base now (`COMMAND_CENTER_API_URL=off` turns it off); `design-bakery`'s own command-center feed is read too; a failing host is asked again after a minute; `/blogs` project rows link the title, and the names in a summary link to the people and partners the post's `mentions` give.

- Card links default to the post pages command-center PR #10 decided: `octodb.design-bakery.com/latest/{slug}` and `nyc.design-bakery.com/about/{slug}`. Owlswift cards stay unlinked until its post pages are decided; those pages go live after the owner approves the command-center screenshots.

**Evidence (before merge).** `pnpm test:homepage-content` (new: about moved, nav link, route, strip after the portfolio) and new `pnpm test:project-posts` (reader and merge, in CI) pass; frontend typecheck, eslint, backend `tsc`, `vite build`, orphans and the CI test list pass locally. Screenshots at 1440x900 and 390x844 of `/`, `/about` and `/blogs`, with production's public API proxied and five real command-center draft rows (seed migrations 0005 to 0007) put through the reader locally, are in the session notes folder, not the repo.

**Not done.**
- Live posts: content.design-bakery.com did not resolve yet on 2026-11-30 and every command-center post is a draft, so the strip and `/blogs` show the blog only until both change. Owlswift's post pages are not decided, so its cards have no link.
- Approved partner profiles on `/about` or in Community: a nice-to-have, waiting on the owner.

### 2026-11-30 06:59:44 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["Live project posts wait on a command-center read API address (COMMAND_CENTER_API_URL, COMMAND_CENTER_SITE_URLS in deploy/vps/.env.api); all command-center posts are drafts."],"changed":["frontend lab and blog pages, backend/src/commandCenter, publicContent route, copilot /about paths, tests, env and route docs"],"completed":["/about page with the about text off the homepage and About in the nav; Latest strip after the portfolio mixing blog and command-center project posts; project posts on /blogs; server-side reader at /api/public/project-posts (commit 528cb1b, PR #271)"],"decisions":["no new decisions"],"evidence":["Local: test:homepage-content, new test:project-posts, frontend typecheck, eslint, backend tsc, vite build, orphans and the CI test list pass; desktop and phone screenshots of /, /about, /blogs taken. CI on PR #271 running at checkpoint time."],"evidence_class":"observed","next_action":"Owner reviews the screenshots and merges PR #271 once checks pass; then set the command-center env on the VPS when its read API has an address.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0168","timestamp":"2026-11-30T06:59:44Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"e798834d2e72bf170a637b1d8aafe9105a7ba0ede302798d1f557323689c0969","request_id":"aa023ebf850d423c8d930b5e1531bfa7","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0168"} -->

Completed:
- /about page with the about text off the homepage and About in the nav; Latest strip after the portfolio mixing blog and command-center project posts; project posts on /blogs; server-side reader at /api/public/project-posts (commit 528cb1b, PR #271)

Evidence:
- Local: test:homepage-content, new test:project-posts, frontend typecheck, eslint, backend tsc, vite build, orphans and the CI test list pass; desktop and phone screenshots of /, /about, /blogs taken. CI on PR #271 running at checkpoint time.

Decisions:
- no new decisions

Changed:
- frontend lab and blog pages, backend/src/commandCenter, publicContent route, copilot /about paths, tests, env and route docs

Blocked/uncertain:
- Live project posts wait on a command-center read API address (COMMAND_CENTER_API_URL, COMMAND_CENTER_SITE_URLS in deploy/vps/.env.api); all command-center posts are drafts.

Next:
- Owner reviews the screenshots and merges PR #271 once checks pass; then set the command-center env on the VPS when its read API has an address.

### 2026-11-30 07:23:14 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["content.design-bakery.com not answering yet; all command-center posts are drafts; COMMAND_CENTER_SITE_URLS waits on the project sites' addresses."],"changed":["backend/src/commandCenter/projectPosts.ts, frontend lib/latestFeed.ts and lib/projectPosts.ts, BlogListPage and writing.css, test-project-posts, env docs and examples"],"completed":["Wired the decided read API: default base https://content.design-bakery.com (no key), design-bakery feed added, failures cached a minute, /blogs links titles and the names in mentions"],"decisions":["no new decisions"],"evidence":["test:project-posts (mentions, default base, off switch, minute cache), test:homepage-content, frontend typecheck, eslint, backend tsc, orphans pass; /blogs project rows rechecked at 1440 and 390 px. content.design-bakery.com did not resolve at checkpoint time."],"evidence_class":"observed","next_action":"Owner reviews the screenshots and merges PR #271 once checks pass; set COMMAND_CENTER_SITE_URLS on the VPS when the project sites have addresses.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0168","timestamp":"2026-11-30T07:23:14Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"f86bd5ff145b80100caea8020d4de389bc6db4bd4a898ec9b5e3ab7f46bcc9c5","request_id":"dd1ab5d3d62c454296e48e4a7a5f280d","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0168"} -->

Completed:
- Wired the decided read API: default base https://content.design-bakery.com (no key), design-bakery feed added, failures cached a minute, /blogs links titles and the names in mentions

Evidence:
- test:project-posts (mentions, default base, off switch, minute cache), test:homepage-content, frontend typecheck, eslint, backend tsc, orphans pass; /blogs project rows rechecked at 1440 and 390 px. content.design-bakery.com did not resolve at checkpoint time.

Decisions:
- no new decisions

Changed:
- backend/src/commandCenter/projectPosts.ts, frontend lib/latestFeed.ts and lib/projectPosts.ts, BlogListPage and writing.css, test-project-posts, env docs and examples

Blocked/uncertain:
- content.design-bakery.com not answering yet; all command-center posts are drafts; COMMAND_CENTER_SITE_URLS waits on the project sites' addresses.

Next:
- Owner reviews the screenshots and merges PR #271 once checks pass; set COMMAND_CENTER_SITE_URLS on the VPS when the project sites have addresses.

### 2026-11-30 07:24:43 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["content.design-bakery.com and the project post pages not live yet; all command-center posts are drafts; Owlswift post pages undecided."],"changed":["backend/src/commandCenter/projectPosts.ts, test-project-posts, env docs and examples, task file"],"completed":["Default card links: Octo and NYC Map Agent post pages from command-center PR #10; Owlswift unlinked"],"decisions":["no new decisions"],"evidence":["test:project-posts (default site URLs, NYC slug link), backend tsc, eslint pass"],"evidence_class":"observed","next_action":"Owner reviews the screenshots and merges PR #271 once checks pass.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0168","timestamp":"2026-11-30T07:24:43Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"77078a9fb8afe8b6f52d7c13d117818278771f8824a48ca83e35059c68efb4e1","request_id":"f7afb3074a8e4551933b38988c982e95","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0168"} -->

Completed:
- Default card links: Octo and NYC Map Agent post pages from command-center PR #10; Owlswift unlinked

Evidence:
- test:project-posts (default site URLs, NYC slug link), backend tsc, eslint pass

Decisions:
- no new decisions

Changed:
- backend/src/commandCenter/projectPosts.ts, test-project-posts, env docs and examples, task file

Blocked/uncertain:
- content.design-bakery.com and the project post pages not live yet; all command-center posts are drafts; Owlswift post pages undecided.

Next:
- Owner reviews the screenshots and merges PR #271 once checks pass.
