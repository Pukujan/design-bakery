# Hero image prompt history

| Field | Value |
|-------|-------|
| **Document date** | 2026-05-22 |
| **Created** | 2026-05-22 |
| **Last updated** | 2026-05-22 |

Active version: **`HERO_IMAGE_PROMPT_VERSION`** in `imagePrompt.ts` (currently **0.3**).

Bump the constant whenever you change prompt lines in `buildHeroImagePrompt` (auto-tagged in API output as `[hero prompt vX.Y]`).

## v0.4 (current — 2026-11-30, TASK-DB-0169)

Owner, on the homepage Latest strip: "these articles dont even look like design bakeries's branding naymore change all of them". Their imagery rules: realistic photos, not illustrations; articles get technology with no people, dark and in the site's palette; no text in the image, because the card shows the title.

- Realistic editorial technology still life (35 mm, film grain), not illustration, cartoon, vector or 3D
- Brand palette whatever the category colour: ink `#0b0b0a` ground, paper `#f2efe8` highlights, at most one lime `#c6f432` accent light
- Per-family hardware scenes (`FAMILY_SCENE`): studio desk, circuit board, data-centre aisle, modular hardware grid
- No people, figures or characters; no text, readable screens, code or logos
- The admin's default Cover art is now "Photo, no text" (`visualMode: 'ai'`), so no title is drawn on the image
- The hero cache is keyed by version, so no v0.3 cartoon is reused

## v0.3 (superseded 2026-11-30)

- **Single square (1:1) master** hero for all formats — one OpenRouter call, then crop + overlay per size
- Square composition with safe center crop to cover (3:2) and OG (1.91:1)
- List/social thumbs: square 640×640 / 800×800 crops from composites
- Typography scales per output dimensions in `renderOverlay.ts`

## v0.2

- Flat vector / cartoon characters, friendly and approachable
- Line art accents, icons, light graphic shapes
- Category-specific scenes (`FAMILY_SCENE`)
- Respects admin **Visual style** preset (minimal / bold / line_art)
- Still: no text/logos in generated art; bottom third clear for overlay

## v0.1 (superseded — 2026-05-22)

Used before v0.2; kept here for reference if you need to revert tone.

```
Professional blog hero cover photograph or cinematic digital art.
Topic: {title}. Category: {label}.
Themes: {tags}.
Color palette anchored on {accentColor}, harmonious gradients.
{FAMILY_MOOD — editorial photo / diagram blueprint / neural nodes / grid}
Wide hero composition with negative space at the bottom third for text overlay.
No text, no letters, no words, no logos, no watermarks, no UI mockups.
High quality, natural lighting, not cheesy stock photo, not cartoon.
```

`FAMILY_MOOD` (v0.1):

| Family | Mood |
|--------|------|
| editorial | soft editorial photography, calm workspace |
| diagram | abstract technical diagram, blueprint feel |
| nodes | neural network shapes, AI lab atmosphere |
| grid | structured grid, modular blocks |

To roll back: set `HERO_IMAGE_PROMPT_VERSION = '0.1'` and restore the v0.1 builder from git history or this doc.
