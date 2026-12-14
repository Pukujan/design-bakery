export const DEFAULT_HOMEPAGE_HERO = {
  title: 'Design Baker',
  description: 'AI Product Engineer · A one-person studio, from research to production',
  ctaLabel: 'Scroll for selected work',
  ctaPath: '#work',
} as const;

export type ApprovedHomepageHero = {
  title: string | null;
  description: string | null;
  ctaLabel: string | null;
  ctaPath: string | null;
};

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

/** Public Command Center response: { site, homepage }, where homepage is the approved live copy or null. */
export function parseApprovedHomepageHero(value: unknown): ApprovedHomepageHero | null {
  if (!value || typeof value !== 'object') return null;
  const envelope = value as { site?: unknown; homepage?: unknown };
  if (envelope.site !== 'design-bakery' || !envelope.homepage || typeof envelope.homepage !== 'object') return null;
  const homepage = envelope.homepage as Record<string, unknown>;
  const ctaPath = text(homepage.ctaPath);
  const ctaLabel = text(homepage.ctaLabel);
  const safeCta = ctaPath && ctaLabel && /^\/(?!\/)/.test(ctaPath) && !/[\\\s]/.test(ctaPath);
  return {
    title: text(homepage.title),
    description: text(homepage.description),
    ctaLabel: safeCta ? ctaLabel : null,
    ctaPath: safeCta ? ctaPath : null,
  };
}

const apiBase = import.meta.env?.VITE_COMMAND_CENTER_API_URL?.trim() || 'https://content.design-bakery.com';
let pending: Promise<ApprovedHomepageHero | null> | null = null;

export function loadApprovedHomepageHero(
  fetcher: typeof fetch = fetch,
  baseUrl: string = apiBase,
): Promise<ApprovedHomepageHero | null> {
  if (pending) return pending;
  pending = fetcher(`${baseUrl.replace(/\/+$/, '')}/api/sites/design-bakery/homepage`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(2_000),
  })
    .then((response) => (response.ok ? response.json() as Promise<unknown> : null))
    .then(parseApprovedHomepageHero)
    .catch(() => null);
  return pending;
}
