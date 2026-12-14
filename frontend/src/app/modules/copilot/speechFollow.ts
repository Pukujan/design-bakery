/**
 * What the screen shows while the call speaks: the sentence being said in the moon's bubble, and the card a list answer names.
 * Pure functions, so the tests read them straight from the source (scripts/test-copilot-follow.mjs).
 */

/** The longest bubble: a sentence past this is cut at a word, so the bubble stays a few lines tall. */
export const BUBBLE_MAX = 150;

/** The answer's sentences, each with where it starts in the text. */
function sentences(text: string): Array<{ text: string; at: number }> {
  const out: Array<{ text: string; at: number }> = [];
  const re = /[^.!?]+(?:[.!?]+["')\]]*|$)\s*/g;
  for (let match = re.exec(text); match && match[0]; match = re.exec(text)) {
    const piece = match[0].trim();
    if (piece) out.push({ text: piece, at: match.index });
  }
  return out;
}

const shorten = (text: string) => {
  if (text.length <= BUBBLE_MAX) return text;
  const cut = text.slice(0, BUBBLE_MAX - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), BUBBLE_MAX * 0.6)).trimEnd()}…`;
};

/**
 * The sentence being spoken `elapsedMs` into the reply, at about `cps` characters a second. The bubble used to show the
 * reply's first 117 characters for the whole reply, so the question it ended on was never on screen ("...and the tax demo
 * l..." while "Want me to open the Maybe project page?" was said, 2026-11-27). Past the estimated end it stays on the last one.
 */
export function spokenSentence(text: string, elapsedMs: number, cps = 14): string {
  const parts = sentences(text.trim());
  if (!parts.length) return '';
  const reached = (Math.max(0, elapsedMs) / 1000) * cps;
  let current = parts[0];
  for (const part of parts) if (part.at <= reached) current = part;
  return shorten(current.text);
}

/** How long the reply takes to say, in ms, at `cps`, plus a short beat for the last sentence to be read. */
export const spokenFor = (text: string, cps = 14) => (text.length / cps) * 1000 + 2500;

/**
 * Which card a list answer names first: a title as a whole word with its own capitals. -1 when it names none. On 2026-11-27
 * the answer recommended Maybe, the first card, while the list scrolled 3.5 screens past it to the ninth.
 */
export function namedCard(answer: string, cards: Array<{ title: string }>): number {
  let best = -1;
  let bestAt = Infinity;
  cards.forEach((card, index) => {
    const title = card.title.trim();
    if (title.length < 3) return;
    const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const at = answer.search(new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'u'));
    if (at >= 0 && at < bestAt) {
      best = index;
      bestAt = at;
    }
  });
  return best;
}

/**
 * Whether the bubble opens below the moon: when above it would run off the top of the screen. `top` is the moon's top edge,
 * `height` the bubble's. It grew upward only, so with the moon parked near the top its first line was above the window.
 */
export const bubbleBelow = (top: number, height: number, gap = 52, margin = 8) => top - gap - height < margin;


/** Keep the current phrase on screen as LiveKit releases spoken words. */
export function livePhrase(transcript: string): string {
  let phrase = '';
  for (const word of transcript.trim().split(/\s+/)) {
    if (/[.!?。！？]["’”)]?$/.test(phrase) || phrase.length + word.length >= 88 ||
        (phrase.length > 44 && /[,;:]$/.test(phrase))) phrase = '';
    phrase = phrase ? phrase + ' ' + word : word;
  }
  return phrase.slice(-BUBBLE_MAX);
}
