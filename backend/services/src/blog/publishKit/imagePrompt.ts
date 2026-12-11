import { resolveCategoryLabel } from './categoryLabels.js';
import { stripMarkdownForCard } from './textUtils.js';
import type { LayoutVariant, TemplateFamily } from './templateSelection.js';
import type { VisualStylePreset } from './types.js';

/**
 * Bump on every hero art-direction change (tagged in prompts + imagePrompt.history.md). The hero cache is keyed by
 * this version, so a bump never reuses art made under an older direction.
 */
export const HERO_IMAGE_PROMPT_VERSION = '0.4';

/**
 * Design Bakery's palette (command-center brands/design-bakery): ink ground, paper highlights, one lime accent.
 * Covers use it whatever the post's category colour is, so every card sits on the site's dark stage.
 */
const BRAND_INK = '#0b0b0a';
const BRAND_PAPER = '#f2efe8';
const BRAND_LIME = '#c6f432';

/** Real technology subjects per template family: hardware and places, never people. */
const FAMILY_SCENE: Record<TemplateFamily, string> = {
  editorial:
    'a dark studio desk at night: an open laptop with its screen turned away from the camera, a mechanical keyboard and a notebook, lit by one low side light',
  diagram:
    'an extreme close-up of a circuit board: traces, solder points and chips, with shallow depth of field and one glowing status LED',
  nodes:
    'the aisle of a dark data centre: server racks with small green and white status lights fading into the dark, bundled fibre-optic cables',
  grid:
    'a top-down view of modular hardware laid out in an ordered grid: server blades, network switches and cable looms on a matte black surface',
};

const STYLE_HINT: Record<VisualStylePreset, string> = {
  auto: 'Balanced exposure, calm and precise.',
  minimal: 'Very sparse frame: one object, lots of dark empty space.',
  bold: 'Strong contrast and a closer crop, the lime accent a little brighter.',
  line_art: 'Graphic and geometric: hard edges, parallel lines and repeated shapes in the hardware.',
};

export function buildHeroImagePrompt(params: {
  title: string;
  excerpt: string;
  category: string;
  categoryLabel?: string;
  tags: string[];
  accentColor: string;
  family: TemplateFamily;
  layout?: LayoutVariant;
  stylePreset?: VisualStylePreset;
  /**
   * The subject and composition for this one picture (Journal covers, TASK-DB-0173): replaces the family's scene so a
   * set of covers gets a different subject and angle each, not one desk forty times.
   */
  scene?: string;
}): string {
  const label = resolveCategoryLabel(params.category, params.categoryLabel);
  const topic = stripMarkdownForCard(params.title);
  const tagHint = params.tags.slice(0, 3).join(', ');

  return [
    `[hero prompt v${HERO_IMAGE_PROMPT_VERSION}]`,
    'A realistic photograph, editorial technology still life, as if shot by a photographer on a 35 mm lens with natural film grain.',
    params.scene
      ? `Subject: ${params.scene}. It stands for "${topic}" without showing any words.`
      : `Subject: ${FAMILY_SCENE[params.family]}. Choose details that quietly suggest the topic "${topic}" (${label}${tagHint ? `; ${tagHint}` : ''}) without showing any words.`,
    `Low-key lighting on a near-black ground (${BRAND_INK}), warm off-white highlights (${BRAND_PAPER}) and at most one small lime-green accent light (${BRAND_LIME}). Mostly dark, deep shadows, no bright backgrounds, no pastel colours.`,
    STYLE_HINT[params.stylePreset ?? 'auto'],
    'Square 1:1 composition with the subject centred and safe margins, so the same photo crops to 3:2 and 1.91:1.',
    'No people: no faces, hands, bodies, silhouettes, figures or characters.',
    'No text of any kind: no letters, numbers, words, readable screens, code, logos, labels or watermarks.',
    'Not an illustration, not a cartoon, not vector art, not a 3D render, not a collage.',
  ].join(' ');
}
