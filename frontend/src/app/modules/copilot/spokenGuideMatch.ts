export type SpokenTarget = { id: string; element: HTMLElement; text: string; words: string[]; order: number };

const STOP_WORDS = new Set(`a an and are as at be been being but by can could did do does for from had has have he her hers him his how i if in into is it its just me more most my no not of on one or our out she so some that the their them then there these they this those through to too up us was we were what when where which who why will with would you your`.split(' '));
const MIN_WORDS = 3;
const WINDOW_WORDS = 24;

export const spokenWords = (text: string) => text
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .match(/[\p{L}\p{N}]{2,}/gu) ?? [];

export function usefulSpokenWords(text: string): string[] {
  return spokenWords(text).filter((word) => !STOP_WORDS.has(word));
}

/** A phrase must share several specific words; a single broad topic word never moves the page. */
export function matchSpokenTarget(spoken: string, targets: SpokenTarget[], excluded = new Set<string>()): SpokenTarget | null {
  const spokenWords = usefulSpokenWords(spoken).slice(-WINDOW_WORDS);
  const spokenSet = new Set(spokenWords);
  if (spokenSet.size < 2) return null;

  let best: SpokenTarget | null = null;
  let bestScore = 0;
  let secondScore = 0;
  for (const target of targets) {
    if (excluded.has(target.id)) continue;
    const matched = new Set(target.words.filter((word) => spokenSet.has(word)));
    const exactShortHeading = target.words.length <= 4 && target.element.matches('h1, h2, h3, h4') && matched.size >= 2;
    if (!exactShortHeading && matched.size < MIN_WORDS) continue;
    const precision = matched.size / spokenSet.size;
    const coverage = matched.size / Math.min(target.words.length, WINDOW_WORDS);
    if (!exactShortHeading && (precision < 0.14 || coverage < 0.2)) continue;
    // Prefer a specific passage over a long card that happens to contain the same words.
    const score = matched.size * 3 + precision * 5 + coverage * 2 - Math.min(target.words.length, 180) / 600;
    if (score > bestScore) {
      secondScore = bestScore;
      bestScore = score;
      best = target;
    } else if (score > secondScore) secondScore = score;
  }
  // When two destinations are equally plausible, wait for more of the spoken phrase.
  return best && (secondScore === 0 || bestScore - secondScore >= 0.6) ? best : null;
}
