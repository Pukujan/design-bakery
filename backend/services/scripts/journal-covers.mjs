#!/usr/bin/env node
/**
 * Covers for Journal posts that have none (TASK-DB-0173): one picture per post from the publish kit's hero prompt
 * v0.4 (a dark editorial technology still life in the brand palette, no people, no text), each with its own subject
 * and composition, stored on Octo files at a stable public URL. Runs where the keys are, inside the API container:
 *
 *   docker exec design-bakery-api node backend/services/scripts/journal-covers.mjs --in /tmp/scenes.json --only <id>
 *   docker exec design-bakery-api node backend/services/scripts/journal-covers.mjs --in /tmp/scenes.json --write
 *
 * --in is a JSON list of { id, title, kind, scene }. Without --write the pictures go to --out (default
 * /tmp/journal-covers) and nothing is uploaded. With --write each picture is uploaded and the map
 * { post id: public url } is written to --out/db-covers.json (posts already in that file are skipped, so a run can be
 * resumed). It writes nothing to any database: the command center sets image_url itself.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const input = arg('--in');
const outDir = arg('--out') ?? '/tmp/journal-covers';
const only = (arg('--only') ?? '').split(',').filter(Boolean);
const write = process.argv.includes('--write');

if (!input) {
  console.error('Pass --in <scenes.json> (a list of { id, title, kind, scene }).');
  process.exit(2);
}
const apiKey = process.env.OPENROUTER_API_KEY?.trim();
if (!apiKey) {
  console.error('OPENROUTER_API_KEY is not set: run this inside the API container.');
  process.exit(1);
}

const lib = '../lib';
const { buildHeroImagePrompt, HERO_IMAGE_PROMPT_VERSION } = await import(`${lib}/blog/publishKit/imagePrompt.js`);
const { generateHeroImage } = await import(`${lib}/blog/publishKit/openrouterImage.js`);
const { uploadOctoPublicFile } = await import(`${lib}/octoFiles.js`);
const { default: sharp } = await import(`${lib}/blog/publishKit/sharpWithFonts.js`);

const posts = JSON.parse(await readFile(input, 'utf8')).filter((p) => p.id && p.title && p.scene);
const todo = only.length ? posts.filter((p) => only.includes(p.id)) : posts;
await mkdir(outDir, { recursive: true });
const mapPath = join(outDir, 'db-covers.json');
const map = await readFile(mapPath, 'utf8')
  .then((text) => JSON.parse(text))
  .catch(() => ({}));

console.log(`${todo.length} post(s), prompt v${HERO_IMAGE_PROMPT_VERSION}, ${write ? 'WRITE' : 'dry run'}`);
let done = 0;
for (const post of todo) {
  if (write && map[post.id]) {
    console.log(`skip ${post.id} ${post.title.slice(0, 50)} (already ${map[post.id]})`);
    done += 1;
    continue;
  }
  try {
    const prompt = buildHeroImagePrompt({
      title: post.title,
      excerpt: '',
      category: post.kind ?? 'event',
      tags: [],
      accentColor: '#c6f432',
      family: 'editorial',
      stylePreset: 'auto',
      scene: post.scene,
    });
    const { png, model } = await generateHeroImage({ apiKey, prompt, aspectRatio: '4:3' });
    // 1600×1200, the Journal grid's 4:3 tiles at 2x; JPEG keeps a photo small.
    const jpeg = await sharp(png).resize(1600, 1200, { fit: 'cover', position: 'centre' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    await writeFile(join(outDir, `${post.id}.jpg`), jpeg);
    if (!write) {
      console.log(`dry ${post.id} ${post.title.slice(0, 50)} → ${outDir}/${post.id}.jpg (${model})`);
      done += 1;
      continue;
    }
    const stored = await uploadOctoPublicFile({
      logicalPath: `journal-covers/${post.id}-${Date.now()}.jpg`,
      buffer: jpeg,
      contentType: 'image/jpeg',
    });
    map[post.id] = stored.url;
    await writeFile(mapPath, `${JSON.stringify(map, null, 2)}\n`);
    console.log(`ok  ${post.id} ${post.title.slice(0, 50)} → ${stored.url}`);
    done += 1;
  } catch (err) {
    console.error(`err ${post.id} ${post.title.slice(0, 50)}: ${err instanceof Error ? err.message : err}`);
  }
}
console.log(`\n${done} of ${todo.length} done${write ? `; map in ${mapPath}` : ''}.`);
process.exit(done === todo.length ? 0 : 1);
