# TASK-DB-0169: blog covers in Design Bakery's brand

**Goal.** Owner, 2026-11-30, on the homepage Latest strip (relayed by the command-center session): "these articles dont even look like design bakeries's branding naymore change all of them". The covers were pastel cartoon illustrations with cartoon people and the title drawn on the image. Owner's imagery rules: realistic photos, not illustrations ("real + generated picture that looks like real events"); articles get technology with no people, dark, in the site's palette; no text in the image, since the card shows the title. Brand sheet: command-center `brands/design-bakery/README.md` (ink `#0b0b0a`, paper `#f2efe8`, one lime `#c6f432`; hero and feature imagery is technology with no people).

**Found.** 33 published posts; 27 have `coverImageUrl` + `thumbnailImageUrl` on `files.design-bakery.com`. The publish kit draws them (`backend/services/src/blog/publishKit/imagePrompt.ts` v0.3 asked for "friendly vector / cartoon" art with characters; `hybrid` mode draws the title over it). The admin defaulted to the template card.

**Done.**
- Hero prompt v0.4: a realistic editorial technology still life per template family (studio desk, circuit board, data-centre aisle, modular hardware), brand palette whatever the category colour, no people, no text, not an illustration. The hero cache is keyed by version, so no cartoon is reused.
- Admin Cover art defaults to "Photo, no text" (`visualMode: 'ai'`).
- `backend/services/scripts/rebrand-covers.mjs`: redoes existing covers through the kit's own render and commit path, inside the API container. Dry run by default (PNGs to `/tmp/rebrand-covers`), `--write` uploads, saves and logs the old URLs for rollback; never saves a template fallback.
- `pnpm test:cover-prompt` in CI.

- 2026-11-30, rebased on main after #271 to #275. The owner, on the live Journal ("looks exactly like old blog section instead of having a lot of images"), said "Yes, generate covers" (relayed by the command-center session): `scene` in the hero prompt, and `scripts/journal-covers.mjs` for the 42 Design Bakery command-center posts without an image (scenes in the session notes folder, `journal-cover-scenes.json`, one subject and angle per post). Octo-workspace posts: the script writes a `{ post id: url }` map; the command center sets image_url.

**Not done (needs the owner's go in the session).** Run it on the VPS after deploy: one dry-run cover, checked against the brand sheet and in the strip at phone and desktop width; then `--id <n> --write` for that one; then `--all --write`; then screenshots of the Latest strip and `/blogs`.

### 2026-11-30 11:28:33 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["Running it on production (SSH to the VPS, image credits, overwriting 27 live covers) waits for the owner's go in this session."],"changed":["imagePrompt.ts and history, BlogPublishKit.tsx and studio types, scripts/rebrand-covers.mjs, test-cover-prompt, CI, publish-kit devlog"],"completed":["Publish kit hero prompt v0.4 (dark realistic technology photo, brand palette, no people, no text); admin default Photo, no text; rebrand-covers.mjs for the 27 existing covers; test:cover-prompt in CI (commit c18a59f)"],"decisions":["no new decisions"],"evidence":["test:cover-prompt, frontend typecheck, eslint, backend build, orphans pass; rebrand-covers refuses to run without the container's OpenRouter key. test:blog-workflow fails on main too (missing scripts/lib/test-helpers.mjs), not in CI."],"evidence_class":"observed","next_action":"After merge and deploy, with the owner's go: one dry-run cover on the VPS, check it, then --write for all 27 and screenshot the Latest strip and /blogs.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0169","timestamp":"2026-11-30T11:28:33Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"5c576519d8eda9522f0a5a4ffed0f4fa886bbf0fcef07a271a0704d2dab52809","request_id":"f8fd5797117042d18a7070ea1c5363f2","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0169"} -->

Completed:
- Publish kit hero prompt v0.4 (dark realistic technology photo, brand palette, no people, no text); admin default Photo, no text; rebrand-covers.mjs for the 27 existing covers; test:cover-prompt in CI (commit c18a59f)

Evidence:
- test:cover-prompt, frontend typecheck, eslint, backend build, orphans pass; rebrand-covers refuses to run without the container's OpenRouter key. test:blog-workflow fails on main too (missing scripts/lib/test-helpers.mjs), not in CI.

Decisions:
- no new decisions

Changed:
- imagePrompt.ts and history, BlogPublishKit.tsx and studio types, scripts/rebrand-covers.mjs, test-cover-prompt, CI, publish-kit devlog

Blocked/uncertain:
- Running it on production (SSH to the VPS, image credits, overwriting 27 live covers) waits for the owner's go in this session.

Next:
- After merge and deploy, with the owner's go: one dry-run cover on the VPS, check it, then --write for all 27 and screenshot the Latest strip and /blogs.

### 2026-11-30 21:22:26 UTC — claude-opus-5.5

<!-- continuity:checkpoint {"agent":"claude-opus-5.5","blocked":["Running covers on the VPS (image credits, Octo uploads with production keys) waits for the owner's own go in this session."],"changed":["imagePrompt.ts, scripts/journal-covers.mjs, test-cover-prompt, CURRENT (conflict kept both), publish-kit devlog, task file"],"completed":["Rebased on main (#271 to #275); per-post scene in the hero prompt; journal-covers.mjs for the 42 imageless Journal posts"],"decisions":["no new decisions"],"evidence":["backend build, test:cover-prompt (scene), test:project-posts, test:homepage-content, typecheck, eslint, orphans pass on the rebased branch."],"evidence_class":"observed","next_action":"Owner's go: merge #272, deploy, one dry-run cover, then --write the 42 and hand the map to the command center.","protocol_version":"0.1.0-draft","schema":"project-continuity.checkpoint.v1","task_id":"DB-0169","timestamp":"2026-11-30T21:22:26Z"} -->
<!-- continuity:checkpoint-operation {"payload_sha256":"e8071af570e214602c060763927c20dc6c60f65370f52fd2e8077b1e6de6a697","request_id":"498e91416a6d4f15b0f1ac66fc6349db","schema":"project-continuity.checkpoint-operation.v1","task_id":"DB-0169"} -->

Completed:
- Rebased on main (#271 to #275); per-post scene in the hero prompt; journal-covers.mjs for the 42 imageless Journal posts

Evidence:
- backend build, test:cover-prompt (scene), test:project-posts, test:homepage-content, typecheck, eslint, orphans pass on the rebased branch.

Decisions:
- no new decisions

Changed:
- imagePrompt.ts, scripts/journal-covers.mjs, test-cover-prompt, CURRENT (conflict kept both), publish-kit devlog, task file

Blocked/uncertain:
- Running covers on the VPS (image credits, Octo uploads with production keys) waits for the owner's own go in this session.

Next:
- Owner's go: merge #272, deploy, one dry-run cover, then --write the 42 and hand the map to the command center.
