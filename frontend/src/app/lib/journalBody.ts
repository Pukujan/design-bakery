/**
 * A Journal post's body, split into the blocks a story page lays out (TASK-DB-0170). The conventions are shared
 * with the command center, which writes every body to them:
 *   pull quote   `> quote text — Name, Role` on its own line (verbatim from a source)
 *   photo        `![caption · credit](url)` on its own line; consecutive photo lines form a gallery
 *   video       a standalone `[Watch …](https://www.linkedin.com/feed/update/urn:li:activity:123/)` or YouTube link
 *   stats band   `:::stats 17 | Checkpoints from one walk ;; 6 of 8 | Signs read exactly :::`
 *   accent       `*word*` in a title, a quote or a `##` heading marks the one word set in the lime serif
 * Everything else stays markdown. Pure, so scripts/test-project-posts.mjs checks it with plain Node.
 */

export type Photo = { url: string; caption: string; credit: string };
export type Stat = { value: string; label: string };

export type BodyBlock =
  | { type: 'markdown'; text: string }
  | { type: 'quote'; text: string; name: string; role: string }
  | { type: 'linkedin-video'; label: string; activity: string }
  | { type: 'youtube-video'; label: string; videoId: string }
  | { type: 'gallery'; photos: Photo[] }
  | { type: 'stats'; stats: Stat[] };

const QUOTE = /^>\s*(.+?)\s+[—–]\s+([^,]+?)(?:,\s*(.+))?\s*$/;
const PHOTO = /^!\[([^\]]*)\]\((\S+?)\)\s*$/;
const LINKEDIN_VIDEO = /^\[(Watch [^\]]+)\]\(https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:activity:(\d+)\/?\)$/;
const YOUTUBE_VIDEO = /^\[(Watch [^\]]+)\]\(https:\/\/(?:www\.)?(?:youtube\.com\/watch\?(?:[^)\s]*&)?v=([A-Za-z0-9_-]{11})(?:&[^)\s]*)?|youtu\.be\/([A-Za-z0-9_-]{11})(?:\?[^)\s]*)?)\)$/;
const STATS = /^:::stats\s+(.+?)\s*:::\s*$/;

/** `caption · credit`: the credit is the part after the last ` · `, so a caption may hold one itself. */
function parsePhoto(caption: string, url: string): Photo {
  const at = caption.lastIndexOf(' · ');
  if (at < 0) return { url, caption: caption.trim(), credit: '' };
  return { url, caption: caption.slice(0, at).trim(), credit: caption.slice(at + 3).trim() };
}

export function parseStats(inner: string): Stat[] {
  return inner
    .split(';;')
    .map((pair) => pair.split('|').map((part) => part.trim()))
    .filter(([value, label]) => value && label)
    .map(([value, label]) => ({ value, label }));
}

const stripQuotes = (s: string) => s.replace(/^["“]\s*/, '').replace(/\s*["”]$/, '');

export function parseJournalBody(body: string): BodyBlock[] {
  const blocks: BodyBlock[] = [];
  let markdown: string[] = [];
  const flush = () => {
    const text = markdown.join('\n').trim();
    if (text) blocks.push({ type: 'markdown', text });
    markdown = [];
  };
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    const quote = QUOTE.exec(trimmed);
    const photo = PHOTO.exec(trimmed);
    const stats = STATS.exec(trimmed);
    const video = LINKEDIN_VIDEO.exec(trimmed);
    const yt = YOUTUBE_VIDEO.exec(trimmed);
    if (video) {
      flush();
      blocks.push({ type: 'linkedin-video', label: video[1], activity: video[2] });
    } else if (yt) {
      flush();
      blocks.push({ type: 'youtube-video', label: yt[1], videoId: yt[2] || yt[3] });
    } else if (quote) {
      flush();
      blocks.push({ type: 'quote', text: stripQuotes(quote[1]), name: quote[2].trim(), role: (quote[3] ?? '').trim() });
    } else if (photo) {
      flush();
      const last = blocks[blocks.length - 1];
      const next = parsePhoto(photo[1], photo[2]);
      if (last?.type === 'gallery') last.photos.push(next);
      else blocks.push({ type: 'gallery', photos: [next] });
    } else if (stats) {
      flush();
      const parsed = parseStats(stats[1]);
      if (parsed.length) blocks.push({ type: 'stats', stats: parsed });
      else markdown.push(line);
    } else {
      // A blank line between two photos keeps them in one gallery.
      const last = blocks[blocks.length - 1];
      if (!trimmed && !markdown.length && last?.type === 'gallery') continue;
      markdown.push(line);
    }
  }
  flush();
  return blocks;
}

export function firstJournalPhoto(body: string): Photo | undefined {
  return parseJournalBody(body).find((block) => block.type === 'gallery')?.photos[0];
}

function openingParagraph(text: string): [string, string] | undefined {
  if (!/^[\p{L}\p{N}“"]/u.test(text)) return undefined;
  const boundary = /\r?\n[ \t]*\r?\n/.exec(text);
  const paragraph = boundary ? text.slice(0, boundary.index) : text;
  // Keep headings, fenced code, and other Markdown blocks together.
  if (/\n[ \t]*(?:[#>`~]|[-*+]\s|\d+[.)]\s)/.test(paragraph)) return undefined;
  return [paragraph, boundary ? text.slice(boundary.index + boundary[0].length).trim() : ''];
}

/** Keep authored photo positions. Give a cover and an older batch of consecutive photos room in the prose. */
export function placeJournalPhotos(blocks: BodyBlock[], cover?: Photo): BodyBlock[] {
  const placed: BodyBlock[] = [];
  const [opening, ...rest] = blocks;
  const unusedCover = cover && !blocks.some((block) => block.type === 'gallery' && block.photos.some((photo) => photo.url === cover.url));
  if (unusedCover) {
    const picture: BodyBlock = { type: 'gallery', photos: [cover] };
    const first = opening?.type === 'markdown' ? openingParagraph(opening.text) : undefined;
    if (first) {
      placed.push({ type: 'markdown', text: first[0] }, picture);
      blocks = first[1] ? [{ type: 'markdown', text: first[1] }, ...rest] : rest;
    } else {
      placed.push(picture);
    }
  }
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    const next = blocks[index + 1];
    if (block.type !== 'gallery' || block.photos.length < 2 || next?.type !== 'markdown' || !openingParagraph(next.text)) {
      placed.push(block);
      continue;
    }
    let following = next.text;
    for (const [photoIndex, photo] of block.photos.entries()) {
      const paragraph = photoIndex ? openingParagraph(following) : undefined;
      if (paragraph) {
        placed.push({ type: 'markdown', text: paragraph[0] });
        following = paragraph[1];
      }
      placed.push({ type: 'gallery', photos: [photo] });
    }
    if (following) placed.push({ type: 'markdown', text: following });
    index += 1;
  }
  return placed;
}

export type Accented = { before: string; accent: string; after: string };

/** `Best Overall at *GISMO*` → the word to set in the lime serif and the text around it; no accent, all `before`. */
export function splitAccent(text: string): Accented {
  const m = /^(.*?)\*([^*]+)\*(.*)$/.exec(text);
  return m ? { before: m[1], accent: m[2], after: m[3] } : { before: text, accent: '', after: '' };
}

/** `6 of 8`, `50 vs 230`: the word between two numbers, set in the serif. */
export function splitFigure(value: string): Accented {
  const m = /^(\d[\d,.]*)\s+([A-Za-z]+)\s+(\d[\d,.]*)$/.exec(value.trim());
  return m ? { before: m[1], accent: m[2], after: m[3] } : { before: value, accent: '', after: '' };
}

/** A link inside the site (a Journal post here), as opposed to an outside page. */
export const isJournalHref = (href: string) => href.startsWith('/journal/');

/** "Photo: Kristin Scholten, LinkedIn" → "Kristin Scholten"; "Photo by Daytona" → "Daytona". Generated images have none. */
export function creditName(credit: string): string {
  return credit
    .replace(/^photos?\s*(by|:)?\s*/i, '')
    .replace(/,\s*(linkedin|x|instagram|twitter|flickr)\.?$/i, '')
    .trim();
}

const listOf = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/**
 * The one plain line that ends a story, in place of credit stamps on the pictures: "Top photo by Kristin Scholten.",
 * "Photos by Kristin Scholten and Daytona.", or "Top photo by A. Other photos by B." Empty when nobody is credited.
 */
export function creditLine(heroCredit: string, photoCredits: string[]): string {
  const hero = creditName(heroCredit);
  const others = [...new Set(photoCredits.map(creditName).filter(Boolean))];
  if (hero && (!others.length || (others.length === 1 && others[0] === hero))) return `Top photo by ${hero}.`;
  if (!hero) return others.length ? `Photo${others.length > 1 ? 's' : ''} by ${listOf(others)}.` : '';
  const rest = others.filter((n) => n !== hero);
  if (others.includes(hero)) return `Photos by ${listOf([hero, ...rest])}.`;
  return `Top photo by ${hero}. Other photos by ${listOf(rest)}.`;
}

/** Every photo credit in a body, for the story's closing credit line. */
export function photoCreditsOf(body: string): string[] {
  return parseJournalBody(body).flatMap((b) => (b.type === 'gallery' ? b.photos.map((p) => p.credit).filter(Boolean) : []));
}

export type EntityTarget = { name: string; url: string };
export type EntityRun = { text: string; href?: string };

const GENERIC_LINK_LABELS = new Set([
  'event page',
  'starter repo',
  'website',
  'github',
  'linkedin',
  'source',
  'more',
  'video',
  'demo',
  'slides',
  'paper',
]);

/** Named mentions and non-generic links on a post, deduped and sorted longest-name-first for clean matching. */
export function entityTargetsOf(post: {
  mentions?: readonly { name: string; url: string | null }[];
  links?: readonly { label: string; url: string; role?: string }[];
}): EntityTarget[] {
  const seen = new Set<string>();
  const out: EntityTarget[] = [];
  for (const m of post.mentions ?? []) {
    const name = m.name.trim();
    if (!name || !m.url) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, url: m.url });
  }
  for (const l of post.links ?? []) {
    if (l.role === 'talk') continue;
    const name = l.label.trim();
    if (name.length < 3 || !l.url || GENERIC_LINK_LABELS.has(name.toLowerCase())) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, url: l.url });
  }
  return out.sort((a, b) => b.name.length - a.name.length || a.name.localeCompare(b.name));
}

const isWordChar = (ch: string | undefined): boolean => Boolean(ch && /[A-Za-z0-9_]/.test(ch));

function findBoundaryMatch(haystack: string, lowerHaystack: string, needleLower: string, from: number): number {
  let at = lowerHaystack.indexOf(needleLower, from);
  while (at >= 0) {
    const before = at > 0 ? haystack[at - 1] : undefined;
    const after = haystack[at + needleLower.length];
    if (!isWordChar(before) && !isWordChar(after)) return at;
    at = lowerHaystack.indexOf(needleLower, at + 1);
  }
  return -1;
}

/** Splits plain text into literal chunks and first-occurrence entity links without matching inside words. */
export function splitEntityRuns(text: string, targets: readonly EntityTarget[], used: Set<string> = new Set()): EntityRun[] {
  if (!text || !targets.length) return text ? [{ text }] : [];
  const lower = text.toLowerCase();
  const runs: EntityRun[] = [];
  let pos = 0;
  while (pos < text.length) {
    let bestAt = -1;
    let bestTarget: EntityTarget | null = null;
    for (const target of targets) {
      const key = target.name.toLowerCase();
      if (used.has(key)) continue;
      const at = findBoundaryMatch(text, lower, key, pos);
      if (at < 0) continue;
      if (bestAt < 0 || at < bestAt || (at === bestAt && target.name.length > (bestTarget?.name.length ?? 0))) {
        bestAt = at;
        bestTarget = target;
      }
    }
    if (bestAt < 0 || !bestTarget) {
      runs.push({ text: text.slice(pos) });
      break;
    }
    if (bestAt > pos) runs.push({ text: text.slice(pos, bestAt) });
    const matched = text.slice(bestAt, bestAt + bestTarget.name.length);
    runs.push({ text: matched, href: bestTarget.url });
    used.add(bestTarget.name.toLowerCase());
    pos = bestAt + bestTarget.name.length;
  }
  return runs;
}

const PROTECTED_MD_TOKEN = /(```[\s\S]*?```|^#{1,6}[ \t]+[^\n]*|`[^`\n]+`|!?\[[^\]]*\]\([^)]*\)|https?:\/\/[^\s)<>]+)/gm;

/** Inserts `[Entity](url)` on the first unlinked prose occurrence of each target, skipping headings, links, and code. */
export function linkEntitiesInMarkdown(
  markdown: string,
  targets: readonly EntityTarget[],
  used: Set<string> = new Set(),
): string {
  if (!markdown || !targets.length) return markdown;
  const apply = (chunk: string) =>
    splitEntityRuns(chunk, targets, used)
      .map((run) => (run.href ? `[${run.text}](${run.href})` : run.text))
      .join('');
  let out = '';
  let last = 0;
  PROTECTED_MD_TOKEN.lastIndex = 0;
  for (const match of markdown.matchAll(PROTECTED_MD_TOKEN)) {
    const at = match.index ?? 0;
    if (at > last) out += apply(markdown.slice(last, at));
    const token = match[0];
    if (token.startsWith('[')) {
      const close = token.indexOf('](');
      const label = close > 1 ? token.slice(1, close).toLowerCase() : '';
      if (label) {
        for (const t of targets) {
          const key = t.name.toLowerCase();
          if (!used.has(key) && findBoundaryMatch(label, label, key, 0) >= 0) used.add(key);
        }
      }
    }
    out += token;
    last = at + token.length;
  }
  if (last < markdown.length) out += apply(markdown.slice(last));
  return out;
}
