#!/usr/bin/env node
/**
 * Redo blog covers in Design Bakery's brand (TASK-DB-0169): a dark technology photo, no people, no text,
 * from the publish kit's own path (hero prompt v0.4 → `renderUnifiedPublishVisuals` in `ai` mode →
 * `commitVisualImages` → `upsertBlogPost`). Runs where the keys are, inside the API container on the VPS:
 *
 *   docker exec design-bakery-api node backend/services/scripts/rebrand-covers.mjs --id 34 --out /tmp/covers
 *   docker exec design-bakery-api node backend/services/scripts/rebrand-covers.mjs --id 34 --write
 *   docker exec design-bakery-api node backend/services/scripts/rebrand-covers.mjs --all --write
 *
 * Without --write nothing is uploaded or saved: the cover and OG PNGs go to --out (default /tmp/rebrand-covers)
 * so they can be looked at first. With --write, each post's old image addresses are appended to
 * --log (default /tmp/rebrand-covers/old-urls.jsonl) before it is changed, so a post can be put back.
 * Only posts that already have a cover are touched. The old Octo files are left in place.
 */
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const ids = (arg('--id') ?? '')
  .split(',')
  .map((v) => Number(v.trim()))
  .filter((n) => Number.isFinite(n) && n > 0);
const all = process.argv.includes('--all');
const write = process.argv.includes('--write');
const outDir = arg('--out') ?? '/tmp/rebrand-covers';
const logPath = arg('--log') ?? join(outDir, 'old-urls.jsonl');

if (!ids.length && !all) {
  console.error('Pass --id <n[,n...]> or --all (add --write to upload and save).');
  process.exit(2);
}
const apiKey = process.env.OPENROUTER_API_KEY?.trim();
if (!apiKey) {
  console.error('OPENROUTER_API_KEY is not set: run this inside the API container.');
  process.exit(1);
}

const lib = '../lib';
const { listBlogPosts, upsertBlogPost } = await import(`${lib}/content/blogPosts.js`);
const { renderUnifiedPublishVisuals } = await import(`${lib}/blog/publishKit/unifiedVisual.js`);
const { commitVisualImages } = await import(`${lib}/blog/publishKit/commitVisual.js`);
const { resolveLayoutVariant, resolveSeed, resolveTemplateFamily } = await import(
  `${lib}/blog/publishKit/templateSelection.js`
);
const { pickReadablePanelMode } = await import(`${lib}/blog/publishKit/contrast.js`);
const { resolveCardBlurb } = await import(`${lib}/blog/publishKit/textUtils.js`);
const { resolveCategoryLabel } = await import(`${lib}/blog/publishKit/categoryLabels.js`);
const { HERO_IMAGE_PROMPT_VERSION } = await import(`${lib}/blog/publishKit/imagePrompt.js`);

const posts = (await listBlogPosts({ includeContent: true, publishedOnly: false }))
  .filter((post) => post.coverImageUrl?.trim())
  .filter((post) => all || ids.includes(post.numericId));

console.log(
  `${posts.length} post(s), prompt v${HERO_IMAGE_PROMPT_VERSION}, ${write ? 'WRITE' : 'dry run'}: ${posts.map((p) => p.numericId).join(', ')}`,
);
await mkdir(outDir, { recursive: true });

let done = 0;
for (const post of posts) {
  const numericId = post.numericId;
  try {
    const color = post.color || '#6366f1';
    const { variants, usedAi, imageModel } = await renderUnifiedPublishVisuals({
      apiKey,
      title: post.title,
      excerpt: resolveCardBlurb(post.excerpt, post.content),
      category: post.category,
      categoryLabel: resolveCategoryLabel(post.category),
      author: post.author,
      accentColor: color,
      tags: (post.tags ?? []).filter(Boolean).slice(0, 3),
      family: resolveTemplateFamily(post.category),
      layout: resolveLayoutVariant(resolveSeed(numericId, numericId), 0),
      panelMode: pickReadablePanelMode(color),
      stylePreset: 'auto',
      visualMode: 'ai',
      preferHeroCache: false,
    });
    // A failed image call falls back to the text template inside the kit; never save that as the new cover.
    if (!usedAi) throw new Error('the image model did not answer (template fallback)');

    await writeFile(join(outDir, `${numericId}-cover.png`), variants.cover);
    await writeFile(join(outDir, `${numericId}-og.png`), variants.og);
    if (!write) {
      console.log(`dry ${numericId} ${post.title.slice(0, 50)} → ${outDir}/${numericId}-cover.png (${imageModel})`);
      done += 1;
      continue;
    }

    const seo = post.seo && typeof post.seo === 'object' ? post.seo : {};
    await appendFile(
      logPath,
      `${JSON.stringify({
        numericId,
        at: new Date().toISOString(),
        coverImageUrl: post.coverImageUrl,
        thumbnailImageUrl: post.thumbnailImageUrl,
        ogImageUrl: seo.ogImageUrl,
        ogImageThumbUrl: seo.ogImageThumbUrl,
        socialOgImageUrl: seo.socialOgImageUrl,
      })}\n`,
    );
    const urls = await commitVisualImages({
      numericId,
      ogPreviewDataUrl: `data:image/png;base64,${variants.og.toString('base64')}`,
      coverPreviewDataUrl: `data:image/png;base64,${variants.cover.toString('base64')}`,
      sameImageForCoverAndOg: false,
    });
    await upsertBlogPost({
      ...post,
      coverImageUrl: urls.coverImageUrl,
      thumbnailImageUrl: urls.thumbnailImageUrl,
      seo: {
        ...seo,
        ogImageUrl: urls.ogImageUrl,
        ogImageThumbUrl: urls.ogImageThumbUrl,
        socialOgImageUrl: urls.socialOgImageUrl,
      },
    });
    console.log(`ok  ${numericId} ${post.title.slice(0, 50)} → ${urls.coverImageUrl}`);
    done += 1;
  } catch (err) {
    console.error(`err ${numericId} ${post.title.slice(0, 50)}: ${err instanceof Error ? err.message : err}`);
  }
}

console.log(`\n${done} of ${posts.length} done${write ? `; old addresses in ${logPath}` : ''}.`);
process.exit(done === posts.length ? 0 : 1);
