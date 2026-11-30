// The blog cover prompt follows the owner's imagery rules (TASK-DB-0169): a realistic dark technology photo in the
// brand palette, no people, no text. Reads the built publish kit (pnpm --dir backend run build first; CI does).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildHeroImagePrompt, HERO_IMAGE_PROMPT_VERSION } from '../backend/services/lib/blog/publishKit/imagePrompt.js';

assert.equal(HERO_IMAGE_PROMPT_VERSION, '0.4');
for (const family of ['editorial', 'diagram', 'nodes', 'grid']) {
  for (const stylePreset of ['auto', 'minimal', 'bold', 'line_art']) {
    const prompt = buildHeroImagePrompt({
      title: 'Hermes as an Agent Runtime Layer',
      excerpt: '',
      category: 'ai-ml',
      categoryLabel: 'AI & ML',
      tags: ['agents', 'runtime'],
      accentColor: '#9B6DD6',
      family,
      layout: 'a',
      stylePreset,
    });
    assert.match(prompt, /realistic photograph/i, `${family}/${stylePreset}: a photo`);
    assert.match(prompt, /#0b0b0a/, 'ink ground');
    assert.match(prompt, /#c6f432/, 'lime accent');
    assert.ok(!prompt.includes('#9B6DD6'), 'the category colour does not set the palette');
    assert.match(prompt, /No people/, 'no people');
    assert.match(prompt, /No text of any kind/, 'no text');
    assert.match(prompt, /Not an illustration, not a cartoon/, 'not an illustration');
    assert.ok(!/friendly vector|cartoon character|mascot/i.test(prompt), 'none of the v0.3 cartoon direction');
  }
}

// A per-post scene (Journal covers) replaces the family scene and keeps every rule.
const scened = buildHeroImagePrompt({
  title: 'Postgres Summit US 2026', excerpt: '', category: 'event', tags: [], accentColor: '#fff', family: 'editorial',
  scene: 'an open server chassis seen from directly above, drives and memory in rows',
});
assert.match(scened, /open server chassis seen from directly above/);
assert.ok(!/dark studio desk at night/.test(scened), 'the family scene is replaced');
assert.match(scened, /No people/);
assert.match(scened, /No text of any kind/);

const kitTypes = await readFile(new URL('../frontend/src/app/modules/blog/studio/types.ts', import.meta.url), 'utf8');
assert.match(kitTypes, /visualMode: 'ai'/, "the admin's default cover is the photo with no title drawn on it");

console.log('Cover prompt checks passed.');
