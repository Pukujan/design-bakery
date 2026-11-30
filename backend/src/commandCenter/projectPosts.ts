/**
 * Project posts from the owner's command center (repo pukujan-lab-2/command-center), read server-side so
 * any key stays in this process. Its read API is GET <base>/api/sites/<project>/posts → { site, posts },
 * published posts only, newest first.
 *
 * Env (all optional):
 * - COMMAND_CENTER_API_URL   the read API's base, default https://content.design-bakery.com; `off` turns the
 *                            project posts off (the site then shows its own posts only)
 * - COMMAND_CENTER_API_KEY   sent as `Authorization: Bearer <key>` when set (the read API needs none today)
 * - COMMAND_CENTER_PROJECTS  comma list of projects, default `design-bakery,octo,nyc-map-agent,owlswift`
 * - COMMAND_CENTER_SITE_URLS `project=url` pairs, comma separated: where a card links, over DEFAULT_SITE_URLS.
 *                            `{slug}` and `{id}` in the url are replaced by the post's, so a site with post pages
 *                            links the post itself; without them a card opens the site; no entry, no link.
 *
 * Kept free of imports so scripts/test-project-posts.mjs can load it with plain Node.
 */

export type ProjectPost = {
  id: string;
  /** The post's address part on its site (command-center migration 0008), or null. */
  slug: string | null;
  project: string;
  projectName: string;
  /** The command center's kind: event, news, article, story, goal, update, partner. Sections split on it. */
  kind: string;
  /** What the post is, as a word: Event, News, Article, Story, Goal, Update, Partner. (A post's `label` means a
   * prize, a time or a tag depending on the site, so it is not used as the type.) */
  type: string;
  title: string;
  summary: string;
  /** The long text, markdown; empty when the post has none. */
  body: string;
  /** The post's own links, shown as its sources on a post page. */
  links: { label: string; url: string }[];
  /** A real award or ranking, a time or a tag, depending on the site; shown beside an event. */
  label: string;
  /** YYYY-MM-DD, or null when the post has no date. */
  date: string | null;
  datePrecision: 'day' | 'month' | 'year';
  imageUrl: string | null;
  /** The post on the project's own site, or null when that site has no address yet. */
  url: string | null;
  /** People and partners the post names, each with their public link (LinkedIn, website) or a consented profile. */
  mentions: { name: string; url: string | null }[];
};

type RawPost = {
  id?: unknown;
  slug?: unknown;
  kind?: unknown;
  title?: unknown;
  summary?: unknown;
  body?: unknown;
  links?: unknown;
  label?: unknown;
  date?: unknown;
  date_precision?: unknown;
  image_url?: unknown;
  url?: unknown;
  mentions?: unknown;
};

export const DEFAULT_BASE_URL = 'https://content.design-bakery.com';

export const DEFAULT_PROJECTS = ['design-bakery', 'octo', 'nyc-map-agent', 'owlswift'] as const;

/**
 * Post pages decided in command-center PR #10. Owlswift's are not decided yet, so its cards have no link; Design
 * Bakery's own command-center posts have no page of their own.
 */
export const DEFAULT_SITE_URLS: Record<string, string> = {
  octo: 'https://octodb.design-bakery.com/latest/{slug}',
  'nyc-map-agent': 'https://nyc.design-bakery.com/about/{slug}',
};

export const PROJECT_NAMES: Record<string, string> = {
  octo: 'Octo',
  'nyc-map-agent': 'NYC Map Agent',
  owlswift: 'Owlswift',
  'design-bakery': 'Design Bakery',
};

const KIND_LABELS: Record<string, string> = {
  story: 'Story',
  event: 'Event',
  goal: 'Goal',
  update: 'Update',
  partner: 'Partner',
  news: 'News',
  article: 'Article',
};

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export function projectName(project: string): string {
  return (
    PROJECT_NAMES[project] ??
    project
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  );
}

/** `octo=https://a,owlswift=https://b/posts/{id}` → { octo: 'https://a', owlswift: 'https://b/posts/{id}' }. */
export function parseSiteUrls(raw: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const pair of (raw ?? '').split(',')) {
    const i = pair.indexOf('=');
    if (i <= 0) continue;
    const key = pair.slice(0, i).trim();
    const url = pair.slice(i + 1).trim();
    if (key && /^https?:\/\//.test(url)) out[key] = url;
  }
  return out;
}

export function parseProjects(raw: string | undefined): string[] {
  const list = (raw ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter((p) => /^[a-z0-9-]+$/.test(p));
  return list.length ? list : [...DEFAULT_PROJECTS];
}

function postUrl(raw: RawPost, id: string, site: string | undefined): string | null {
  const own = text(raw.url);
  if (/^https?:\/\//.test(own)) return own;
  if (!site) return null;
  const slug = text(raw.slug);
  // No slug for a post-page template: open the site's home rather than a broken post address.
  if (site.includes('{slug}') && !/^[a-z0-9-]+$/.test(slug)) return `${new URL(site.replaceAll('{slug}', 'x')).origin}/`;
  return site.replaceAll('{slug}', slug).replaceAll('{id}', encodeURIComponent(id));
}

/** A mention's link: absolute as given; a profile path (/people/<slug>) on the project's site when that site has an address. */
function mentionUrl(url: string, site: string | undefined): string | null {
  if (/^https?:\/\//.test(url)) return url;
  if (!url.startsWith('/') || !site) return null;
  try {
    return new URL(url, new URL(site.replaceAll('{slug}', 'x').replaceAll('{id}', 'x')).origin).toString();
  } catch {
    return null;
  }
}

function normalizeMentions(raw: unknown, site: string | undefined): ProjectPost['mentions'] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((m) => ({ name: text((m as { name?: unknown })?.name), url: text((m as { url?: unknown })?.url) }))
    .filter((m) => m.name)
    .map((m) => ({ name: m.name, url: m.url ? mentionUrl(m.url, site) : null }));
}

/** Links with a label and an absolute http(s) address; anything else is dropped. */
function normalizeLinks(raw: unknown): ProjectPost['links'] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((l) => ({ label: text((l as { label?: unknown })?.label), url: text((l as { url?: unknown })?.url) }))
    .filter((l) => l.label && /^https?:\/\//.test(l.url));
}

/** One project's response → cards. Drops anything without an id or a title; never throws on odd input. */
export function normalizeProjectPosts(project: string, body: unknown, site?: string): ProjectPost[] {
  const posts = (body as { posts?: unknown } | null)?.posts;
  if (!Array.isArray(posts)) return [];
  const out: ProjectPost[] = [];
  for (const raw of posts as RawPost[]) {
    if (!raw || typeof raw !== 'object') continue;
    const id = raw.id == null ? '' : String(raw.id);
    const title = text(raw.title);
    if (!id || !title) continue;
    const kind = text(raw.kind).toLowerCase();
    const date = text(raw.date);
    const precision = text(raw.date_precision);
    const slug = text(raw.slug);
    out.push({
      id,
      slug: /^[a-z0-9-]+$/.test(slug) ? slug : null,
      project,
      projectName: projectName(project),
      kind: kind || 'post',
      type: KIND_LABELS[kind] ?? 'Post',
      title,
      summary: text(raw.summary),
      body: text(raw.body),
      links: normalizeLinks(raw.links),
      label: text(raw.label),
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
      datePrecision: precision === 'month' || precision === 'year' ? precision : 'day',
      imageUrl: /^https?:\/\//.test(text(raw.image_url)) ? text(raw.image_url) : null,
      url: postUrl(raw, id, site),
      mentions: normalizeMentions(raw.mentions, site),
    });
  }
  return out;
}

/** Newest first; undated posts last, in the order they came. */
export function sortProjectPosts(posts: ProjectPost[]): ProjectPost[] {
  return posts
    .map((post, index) => ({ post, index }))
    .sort((a, b) => {
      if (a.post.date && b.post.date && a.post.date !== b.post.date) return a.post.date < b.post.date ? 1 : -1;
      if (a.post.date && !b.post.date) return -1;
      if (!a.post.date && b.post.date) return 1;
      return a.index - b.index;
    })
    .map(({ post }) => post);
}

type Fetcher = (url: string, init: { headers: Record<string, string>; signal: AbortSignal }) => Promise<{
  ok: boolean;
  json(): Promise<unknown>;
}>;

export type ProjectPostsConfig = {
  baseUrl: string;
  apiKey?: string;
  projects: string[];
  siteUrls: Record<string, string>;
};

export function configFromEnv(env: Record<string, string | undefined> = process.env): ProjectPostsConfig | null {
  const raw = env.COMMAND_CENTER_API_URL?.trim();
  if (raw === 'off') return null;
  const baseUrl = (raw || DEFAULT_BASE_URL).replace(/\/+$/, '');
  if (!/^https?:\/\//.test(baseUrl)) return null;
  return {
    baseUrl,
    apiKey: env.COMMAND_CENTER_API_KEY?.trim() || undefined,
    projects: parseProjects(env.COMMAND_CENTER_PROJECTS),
    siteUrls: { ...DEFAULT_SITE_URLS, ...parseSiteUrls(env.COMMAND_CENTER_SITE_URLS) },
  };
}

const TTL_MS = 60_000;
const TIMEOUT_MS = 4_000;
const cache = new Map<string, { at: number; posts: ProjectPost[] }>();

/**
 * Every configured project's published posts, merged newest first. A project that cannot be read keeps its
 * last good answer (or none), so one site being down never empties the strip.
 */
export async function loadProjectPosts(
  config: ProjectPostsConfig | null = configFromEnv(),
  fetcher: Fetcher = fetch as unknown as Fetcher,
  now: () => number = Date.now,
): Promise<ProjectPost[]> {
  if (!config) return [];
  const headers: Record<string, string> = { accept: 'application/json' };
  if (config.apiKey) headers.authorization = `Bearer ${config.apiKey}`;
  const lists = await Promise.all(
    config.projects.map(async (project) => {
      const key = `${config.baseUrl}|${project}`;
      const hit = cache.get(key);
      if (hit && now() - hit.at < TTL_MS) return hit.posts;
      try {
        const res = await fetcher(`${config.baseUrl}/api/sites/${project}/posts`, {
          headers,
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!res.ok) throw new Error(`HTTP not ok for ${project}`);
        const posts = normalizeProjectPosts(project, await res.json(), config.siteUrls[project]);
        cache.set(key, { at: now(), posts });
        return posts;
      } catch {
        // Keep the last good answer, and wait a minute before asking a failing host again.
        const posts = hit?.posts ?? [];
        cache.set(key, { at: now(), posts });
        return posts;
      }
    }),
  );
  return sortProjectPosts(lists.flat());
}

export function clearProjectPostsCache(): void {
  cache.clear();
}
