# TASK-DB-0169: blog covers in Design Bakery's brand

**Goal.** Owner, 2026-11-30, on the homepage Latest strip (relayed by the command-center session): "these articles dont even look like design bakeries's branding naymore change all of them". The covers were pastel cartoon illustrations with cartoon people and the title drawn on the image. Owner's imagery rules: realistic photos, not illustrations ("real + generated picture that looks like real events"); articles get technology with no people, dark, in the site's palette; no text in the image, since the card shows the title. Brand sheet: command-center `brands/design-bakery/README.md` (ink `#0b0b0a`, paper `#f2efe8`, one lime `#c6f432`; hero and feature imagery is technology with no people).

**Found.** 33 published posts; 27 have `coverImageUrl` + `thumbnailImageUrl` on `files.design-bakery.com`. The publish kit draws them (`backend/services/src/blog/publishKit/imagePrompt.ts` v0.3 asked for "friendly vector / cartoon" art with characters; `hybrid` mode draws the title over it). The admin defaulted to the template card.

**Done.**
- Hero prompt v0.4: a realistic editorial technology still life per template family (studio desk, circuit board, data-centre aisle, modular hardware), brand palette whatever the category colour, no people, no text, not an illustration. The hero cache is keyed by version, so no cartoon is reused.
- Admin Cover art defaults to "Photo, no text" (`visualMode: 'ai'`).
- `backend/services/scripts/rebrand-covers.mjs`: redoes existing covers through the kit's own render and commit path, inside the API container. Dry run by default (PNGs to `/tmp/rebrand-covers`), `--write` uploads, saves and logs the old URLs for rollback; never saves a template fallback.
- `pnpm test:cover-prompt` in CI.

**Not done (needs the owner's go in the session).** Run it on the VPS after deploy: one dry-run cover, checked against the brand sheet and in the strip at phone and desktop width; then `--id <n> --write` for that one; then `--all --write`; then screenshots of the Latest strip and `/blogs`.
