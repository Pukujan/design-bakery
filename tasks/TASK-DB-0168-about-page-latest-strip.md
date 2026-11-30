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

**Evidence (before merge).** `pnpm test:homepage-content` (new: about moved, nav link, route, strip after the portfolio) and new `pnpm test:project-posts` (reader and merge, in CI) pass; frontend typecheck, eslint, backend `tsc`, `vite build`, orphans and the CI test list pass locally. Screenshots at 1440x900 and 390x844 of `/`, `/about` and `/blogs`, with production's public API proxied and five real command-center draft rows (seed migrations 0005 to 0007) put through the reader locally, are in the session notes folder, not the repo.

**Not done.**
- Live posts: `COMMAND_CENTER_API_URL` (and `COMMAND_CENTER_SITE_URLS`) are unset until the command-center read API has an address; until then the strip and `/blogs` show the blog only. All 48 command-center posts are drafts.
- Approved partner profiles on `/about` or in Community: a nice-to-have, waiting on the owner.
