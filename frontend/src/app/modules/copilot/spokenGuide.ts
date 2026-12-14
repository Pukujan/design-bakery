import { agentCursor } from './agentCursor';
import { matchSpokenTarget, usefulSpokenWords, type SpokenTarget } from './spokenGuideMatch';
const MIN_MOVE_GAP_MS = 1_050;
const MIN_NEW_TEXT = 16;
const MAX_TARGETS = 500;

function partsFor(element: HTMLElement): string[] {
  const tag = element.tagName.toLowerCase();
  if (tag === 'figure') {
    const caption = element.querySelector('figcaption')?.textContent ?? '';
    const alt = [...element.querySelectorAll('img[alt]')].map((img) => img.getAttribute('alt') ?? '').join(' ');
    return [`${caption} ${alt}`.trim()];
  }
  const text = element.innerText?.trim() || element.textContent?.trim() || '';
  if (['p', 'li', 'blockquote', 'figcaption'].includes(tag)) {
    return text.split(/(?<=[.!?])\s+/u).map((part) => part.trim()).filter(Boolean);
  }
  return [text];
}

function collectTargets(): SpokenTarget[] {
  const root = document.querySelector<HTMLElement>('main') ?? document.body;
  const selectors = [
    'h1, h2, h3, h4',
    'p, li, blockquote, figure, figcaption',
    'article',
    '[data-spoken-guide]',
    'a:has(h2, h3, h4)',
  ].join(',');
  const targets: SpokenTarget[] = [];
  const seenParts = new Set<string>();

  for (const element of root.querySelectorAll<HTMLElement>(selectors)) {
    if (element.closest('[aria-hidden="true"], [inert], nav, header, footer, [data-spoken-guide-ignore]')) continue;
    // Large article wrappers duplicate every paragraph in their text. Keep them only when they are compact cards.
    if (element.matches('article') && element.querySelectorAll('p, figure, blockquote').length > 2) continue;
    // A linked card is useful as one target; ordinary inline links are not.
    if (element.matches('a') && !element.querySelector('h2, h3, h4')) continue;
    if (!element.getClientRects().length) continue;
    for (const [partIndex, part] of partsFor(element).entries()) {
      const terms = usefulSpokenWords(part);
      if (terms.length < 2 || terms.length > 180) continue;
      const key = terms.join(' ');
      if (seenParts.has(key)) continue;
      seenParts.add(key);
      targets.push({ id: `${targets.length}:${partIndex}`, element, text: part, words: terms, order: targets.length });
      if (targets.length >= MAX_TARGETS) return targets;
    }
  }
  return targets;
}

function scrollTarget(element: HTMLElement, reducedMotion: boolean): void {
  const rect = element.getBoundingClientRect();
  const comfortableTop = Math.max(120, Math.min(window.innerHeight * 0.3, 240));
  if (rect.top >= comfortableTop && rect.bottom <= window.innerHeight * 0.88) return;
  const top = Math.max(0, window.scrollY + rect.top - comfortableTop);
  window.scrollTo({ top, behavior: reducedMotion ? 'instant' : 'smooth' });
}

function isScrollKey(event: KeyboardEvent): boolean {
  return ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)
    && !(event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName));
}

/**
 * Follows the current spoken text through matching passages on this page. `progress` accepts cumulative text, not deltas.
 * Call `stop` on interruption/end; manual wheel, touch, or scroll-key input stops the guide immediately as well.
 */
export function createSpokenGuide(): { progress(text: string): void; stop(): void } {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = collectTargets();
  const visited = new Set<string>();
  const marked = new Set<HTMLElement>();
  let active: HTMLElement | null = null;
  let lastText = '';
  let lastScanLength = 0;
  let lastMoveAt = 0;
  let stopped = false;

  const clearActive = () => {
    for (const element of marked) element.removeAttribute('data-spoken-guide-active');
    marked.clear();
    active = null;
    agentCursor.unperch();
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.removeEventListener('wheel', onManualInput);
    window.removeEventListener('touchstart', onManualInput);
    window.removeEventListener('keydown', onKeyDown, true);
    window.scrollTo({ top: window.scrollY, behavior: 'instant' });
    clearActive();
  };
  const onManualInput = () => stop();
  const onKeyDown = (event: KeyboardEvent) => { if (isScrollKey(event)) stop(); };
  window.addEventListener('wheel', onManualInput, { passive: true });
  window.addEventListener('touchstart', onManualInput, { passive: true });
  window.addEventListener('keydown', onKeyDown, true);

  return {
    progress(text: string) {
      if (stopped || !text || text === lastText) return;
      lastText = text;
      if (text.length - lastScanLength < MIN_NEW_TEXT && !/[.!?]\s*$/u.test(text)) return;
      lastScanLength = text.length;
      const recent = usefulSpokenWords(text).slice(-24).join(' ');
      const target = matchSpokenTarget(recent, targets, visited);
      if (!target || Date.now() - lastMoveAt < MIN_MOVE_GAP_MS) return;
      visited.add(target.id);
      lastMoveAt = Date.now();
      const newElement = target.element !== active;
      if (newElement) clearActive();
      active = target.element;
      active.setAttribute('data-spoken-guide-active', '');
      marked.add(active);
      if (newElement) {
        scrollTarget(active, reduceMotion);
        if (!reduceMotion) void agentCursor.perch(active);
      }
    },
    stop,
  };
}
