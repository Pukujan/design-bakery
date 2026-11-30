/**
 * A Journal post's body, split into the blocks a story page lays out (TASK-DB-0170). The conventions are shared
 * with the command center, which writes every body to them:
 *   pull quote   `> quote text — Name, Role` on its own line (verbatim from a source)
 *   photo        `![caption · credit](url)` on its own line; consecutive photo lines form a gallery
 *   stats band   `:::stats 17 | Checkpoints from one walk ;; 6 of 8 | Signs read exactly :::`
 *   card         `:::card Also winning that day | ShadeQueue | text | 50 vs 230 | figure label :::` (the last two
 *                optional): the winner or "also" card on an event page
 *   accent       `*word*` in a title, a quote or a card marks the one word set in the lime serif
 * Everything else stays markdown. Pure, so scripts/test-project-posts.mjs checks it with plain Node.
 */

export type Photo = { url: string; caption: string; credit: string };
export type Stat = { value: string; label: string };

export type BodyBlock =
  | { type: 'markdown'; text: string }
  | { type: 'quote'; text: string; name: string; role: string }
  | { type: 'gallery'; photos: Photo[] }
  | { type: 'stats'; stats: Stat[] }
  | { type: 'card'; kicker: string; title: string; text: string; figure: string; figureLabel: string };

const QUOTE = /^>\s*(.+?)\s+[—–]\s+([^,]+?)(?:,\s*(.+))?\s*$/;
const PHOTO = /^!\[([^\]]*)\]\((\S+?)\)\s*$/;
const STATS = /^:::stats\s+(.+?)\s*:::\s*$/;
const CARD = /^:::card\s+(.+?)\s*:::\s*$/;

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
    const card = CARD.exec(trimmed);
    if (card) {
      flush();
      const [kicker = '', title = '', text = '', figure = '', figureLabel = ''] = card[1].split('|').map((p) => p.trim());
      if (title) blocks.push({ type: 'card', kicker, title, text, figure, figureLabel });
      else markdown.push(line);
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
