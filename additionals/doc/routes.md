# Routes reference

Complete list of URLs for the Design Bakery app. All paths are client-side routes (SPA); `deploy/vps/Caddyfile` rewrites unknown paths to `index.html`.

Defined in `src/app/App.tsx` and [`src/app/modules/admin/adminRoutes.tsx`](../../frontend/src/app/modules/admin/adminRoutes.tsx).

---

## Quick map

```mermaid
flowchart LR
  subgraph public [Public]
    root["/"]
    blogs["/blogs"]
  end
  subgraph admin [Admin auth required]
    login["/admin/login"]
    adminDef["/admin/* and /admin/endtoend-engineer/*"]
  end
  login --> adminDef
```

---

## Public routes

### Public site

Base path: **none** (`portfolioId: endtoend-engineer`). Includes top `Navigation`.

| URL | Component | Description |
|-----|-----------|-------------|
| `/` | `LabHomePage` | Lab homepage: hero, compact expandable capabilities ledger with balanced 3-up proof row, selected work, then the Obvious-inspired 3D Latest catalogue deck (with dark sculptural Writing covers replacing legacy illustrations, blog and studio releases/events/news, TASK-DB-0168); full-width sliding mobile menu tray below `760px`. |
| `/about` | `LabAboutPage` | The about text `/admin` edits (`about-content`, `engineering_about_content`) plus work history (`Roles` / `<LabExperience />`), moved off the homepage over an interactive cursor- and scroll-reactive galaxy wire-strand backdrop (`buildGalaxy`). |
| `/lab` | `LabHomePage` | Alias of `/` |
| `/blogs` | `BlogListPage` | Writing: the owner's personal blog only |
| `/journal` | `JournalPage` | The command-center studio log (`design-bakery` by default, TASK-DB-0170): tabs Events (`event`), News (`news`) and Releases (`article`, `story`, with `?tab=articles` aliased to `releases`); goals, updates and partner posts are in no tab; posts with a picture in a staggered image grid like the home page's Work section (condensed caps title, plain date), the rest as plain rows of a date and a title under "More events"; nothing in mono (TASK-DB-0172, TASK-DB-0173) |
| `/journal/:project/:slug` | `JournalPostPage` | A Journal story, laid out by kind: `EventStory` (full-bleed photo, who was there, quote, stats, build rows, winner card), `ArticleStory` (the argument, sections, Journal posts it cites), `NewsStory` (fact sheet). Bodies follow `lib/journalBody.ts`, auto-linking the first unlinked prose occurrence of verified `mentions` and named `links` across both intro summaries and story bodies (with `/people/pujan-bajracharya` resolving to `/about`). A standalone “Watch” link to a public LinkedIn activity embeds the player in the story and links to the original post. Posts with a hosted `video_url` render a native HTML5 `<video>` player above the story body. |
| `/blogs/:blogId` | `BlogDetailPage` | Shared blog detail page |

Legacy public portfolio URLs redirect to `/` and are documented in [`routes-archive.md`](./routes-archive.md).

### Auth

| URL | Component | Description |
|-----|-----------|-------------|
| `/admin/login` | `AdminLogin` | Firebase email/password login; redirects to `/admin` on success |

---

## In-page section anchors

Hash links (`#section-id`) scroll within the current engineering home. Navbar **Projects**, **About**, and **Contact** use these on `/`.

### Engineering home

| Anchor | Section |
|--------|---------|
| `#projects` | Engineering projects |
| `#about` | About me |
| `#skills` | Skills and technologies |
| `#insights` | Engineering insights (blog teasers) |
| `#contact` | Let's connect |

`RelevantExperience` is rendered on the page but has no `id` on its `<section>` today, so it is not reachable via navbar hash links.

## Admin routes

Requires Firebase auth (except `/admin/login`). Unauthenticated users are redirected to login.

Single profile (`endtoend-engineer`) since TASK-DB-0049 — no portfolio switcher. `/admin/*` and `/admin/endtoend-engineer/*` mount the same editors; sidebar links use the `/admin/endtoend-engineer` base.

| Path (relative to admin base) | Editor |
|-----|--------|
| *(index)*, `blog` | `BlogEditor` |
| `blog-categories` | `BlogCategoriesEditor` |
| `projects` | `ProjectsEditor` |
| `hero` | `EngineeringHeroEditor` |
| `community` | `EngineeringCommunityEditor` |
| `about-content` | `EngineeringAboutEditor` |
| `engineering-skills-meta` | `EngineeringSkillsMetaEditor` |
| `contact-section` | `ContactSectionEditor` |
| `footer` | `FooterEditor` |
| `relevant-experience` | `RelevantExperienceEditor` |
| `engineering-skills` | `EngineeringSkillsEditor` |
| `media-library` | `MediaLibraryEditor` |
| `cover-studio`, `cover-studio/pack/:packId` | `CoverStudioEditor`, `CoverStudioPackEditor` |
| `contact` | `ContactEditor` (social links) |

The design-portfolio editors and `frontend/src/app/modules/design/` were deleted in TASK-DB-0049 (unreachable; recover from git history).

Blog editors edit the **same** shared `blog_posts` / `blog_categories` data.

---

## Public navbar vs routes

The lab pages share one top bar (`LabBar` in `modules/lab/LabHeader.tsx`).

| Nav control | Target |
|-------------|--------|
| Logo / brand | `/` |
| Work | `/#work` |
| About | `/about` |
| Writing | `/blogs` |
| Research | `/research` |
| Journal | `/journal` |
| Contact | `/contact` |

**Not in public nav:** Legacy portfolios, design, admin, portfolio switcher.

---

## Routes not registered in `App.tsx`

These files exist but are **not** mounted on a path:

| File | Notes |
|------|--------|
| `src/app/components/BlogPage.tsx` | Legacy/alternate blog UI; superseded by `BlogListPage` |
| `src/app/components/BlogPostPage.tsx` | Unused standalone post layout |

---

## Adding a new portfolio (route checklist)

1. Public: add `/your-slug` plus any blog routes you need under `PortfolioPublicLayout` in `App.tsx`.
2. Register `your-slug` in [`registry.ts`](../../frontend/src/app/portfolios/registry.ts).
3. Admin: add `<Route path="/admin/your-slug" element={<AdminLayoutShell />}>` with `buildAdminChildRoutes('your-slug')`.
4. Update `getPortfolioFromPathname` and `getPortfolioIdFromAdminPath`.
5. Document new URLs in this file.

---

## Related docs

- [project-guide.md](./project-guide.md) — architecture and data loading
- [README.md](./README.md) — quick start
