/**
 * Project posts from the owner's command center (repo pukujan-lab-2/command-center), read server-side so
 * any key stays in this process. Its read API is GET <base>/api/sites/<project>/posts → { site, posts },
 * published posts only, newest first.
 *
 * Env (all optional):
 * - COMMAND_CENTER_API_URL   the read API's base, default https://content.design-bakery.com; `off` turns the
 *                            project posts off (the site then shows its own posts only)
 * - COMMAND_CENTER_API_KEY   sent as `Authorization: Bearer <key>` when set (the read API needs none today)
 * - COMMAND_CENTER_PROJECTS  comma list of projects, default `design-bakery`
 * - COMMAND_CENTER_SITE_URLS `project=url` pairs, comma separated: where a card links, over DEFAULT_SITE_URLS.
 *                            `{slug}` and `{id}` in the url are replaced by the post's, so a site with post pages
 *                            links the post itself; without them a card opens the site; no entry, no link.
 *
 * Kept free of imports so scripts/test-project-posts.mjs can load it with plain Node.
 */

/**
 * A post's link. `role: "talk"` marks a recorded talk (shown as a talk card, with its speaker, title and a frame);
 * any other link is a source.
 */
export type PostLink = {
  label: string;
  url: string;
  role?: string;
  speaker?: string;
  title?: string;
  image?: string;
};

export type PostMention = {
  name: string;
  url: string | null;
  kind?: string;
  slug?: string;
};

export type ProjectTopic = {
  slug: string;
  label: string;
};

export type ProjectBacklink = {
  slug: string;
  kind: string;
  title: string;
  date: string | null;
};

export type ProjectPost = {
  id: string;
  /** The post's address part on its site (command-center migration 0008), or null. */
  slug: string | null;
  project: string;
  projectName: string;
  /** The command center's kind: event, news, article, story, goal, update, partner. Sections split on it. */
  kind: string;
  /**
   * The happening the post is about (command-center `moments.slug`, read API since command-center #15), shared by
   * every site's copy of a cross-posted event; null when the post has none.
   */
  moment: string | null;
  /** What the post is, as a word: Event, News, Article, Story, Goal, Update, Partner. (A post's `label` means a
   * prize, a time or a tag depending on the site, so it is not used as the type.) */
  type: string;
  title: string;
  summary: string;
  /** The long text, markdown; empty when the post has none. */
  body: string;
  /** The post's own links, shown as its sources on a post page. */
  links: PostLink[];
  /** A real award or ranking, a time or a tag, depending on the site; shown beside an event. */
  label: string;
  /** YYYY-MM-DD, or null when the post has no date. */
  date: string | null;
  datePrecision: 'day' | 'month' | 'year';
  imageUrl: string | null;
  /** The picture's caption and credit; empty for a generated image. */
  imageCaption: string;
  videoUrl: string | null;
  /** The post on the project's own site, or null when that site has no address yet. */
  url: string | null;
  /** People and partners the post names, each with their public link (LinkedIn, website) or a consented profile. */
  mentions: PostMention[];
  /** Topics assigned to this post in Command Center. */
  topics: ProjectTopic[];
  /** Other published posts connected via shared entities or links. */
  backlinks: ProjectBacklink[];
};

type RawPost = {
  id?: unknown;
  slug?: unknown;
  moment?: unknown;
  kind?: unknown;
  title?: unknown;
  summary?: unknown;
  body?: unknown;
  links?: unknown;
  label?: unknown;
  date?: unknown;
  date_precision?: unknown;
  image_url?: unknown;
  image_caption?: unknown;
  video_url?: unknown;
  url?: unknown;
  mentions?: unknown;
  topics?: unknown;
  backlinks?: unknown;
};

export const DEFAULT_BASE_URL = 'https://content.design-bakery.com';

export const DEFAULT_PROJECTS = ['design-bakery'] as const;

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

/** A mention's link: absolute as given; `/people/pujan-bajracharya` -> `/about` on Design Bakery; else profile paths resolve on the project's site when configured. */
function mentionUrl(url: string, site: string | undefined, project?: string): string | null {
  if (/^https?:\/\//.test(url)) return url;
  if (project === 'design-bakery' && url === '/people/pujan-bajracharya') return '/about';
  if (!url.startsWith('/') || !site) return null;
  try {
    return new URL(url, new URL(site.replaceAll('{slug}', 'x').replaceAll('{id}', 'x')).origin).toString();
  } catch {
    return null;
  }
}

/** People and partners a post names: name, link and kind. */
function normalizeMentions(raw: unknown, site: string | undefined, project?: string): ProjectPost['mentions'] {
  if (!Array.isArray(raw)) return [];
  const out: ProjectPost['mentions'] = [];
  for (const m of raw as Record<string, unknown>[]) {
    const name = text(m?.name);
    if (!name) continue;
    const url = text(m?.url);
    const mention: ProjectPost['mentions'][number] = { name, url: url ? mentionUrl(url, site, project) : null };
    if (text(m?.kind)) mention.kind = text(m?.kind);
    const slug = text(m?.slug);
    if (/^[a-z0-9-]+$/.test(slug)) mention.slug = slug;
    out.push(mention);
  }
  return out;
}

function normalizeTopics(raw: unknown): ProjectTopic[] {
  if (!Array.isArray(raw)) return [];
  const out: ProjectTopic[] = [];
  const seen = new Set<string>();
  for (const t of raw as Record<string, unknown>[]) {
    const slug = text(t?.slug);
    const label = text(t?.label);
    if (!/^[a-z0-9-]+$/.test(slug) || !label || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ slug, label });
  }
  return out;
}

function normalizeBacklinks(raw: unknown): ProjectBacklink[] {
  if (!Array.isArray(raw)) return [];
  const out: ProjectBacklink[] = [];
  const seen = new Set<string>();
  for (const b of raw as Record<string, unknown>[]) {
    const slug = text(b?.slug);
    const title = text(b?.title);
    if (!/^[a-z0-9-]+$/.test(slug) || !title || seen.has(slug)) continue;
    seen.add(slug);
    const kind = text(b?.kind).toLowerCase() || 'post';
    const date = text(b?.date);
    out.push({ slug, kind, title, date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null });
  }
  return out;
}

/** Links with a label and an absolute http(s) address; anything else is dropped. */
/** A path on the command center's host (`/_site/posts/x.jpg`) made absolute; absolute URLs pass; anything else is dropped. */
export function assetUrl(value: string, assetBase: string): string | null {
  if (/^https?:\/\//.test(value)) return value;
  if (value.startsWith('/_site/')) return `${assetBase}${value}`;
  return null;
}

/**
 * The body as the Journal renders it: pictures on the command center's host made absolute, and Octo's own post
 * links (`/latest/<slug>`) pointed at their Journal pages here.
 */
export function resolveBody(body: string, project: string, assetBase: string): string {
  let out = body.replace(/\]\((\/_site\/[^)\s]+)\)/g, (_m, path: string) => `](${assetBase}${path})`);
  if (project === 'octo') out = out.replace(/\]\(\/latest\/([a-z0-9-]+)\)/g, (_m, slug: string) => `](/journal/octo/${slug})`);
  return out;
}

function normalizeLinks(raw: unknown, assetBase: string): PostLink[] {
  if (!Array.isArray(raw)) return [];
  const out: PostLink[] = [];
  for (const l of raw as Record<string, unknown>[]) {
    const url = text(l?.url);
    const role = text(l?.role);
    const title = text(l?.title);
    const label = text(l?.label) || title;
    if (!label || !/^https?:\/\//.test(url)) continue;
    const link: PostLink = { label, url };
    if (role) link.role = role;
    if (text(l?.speaker)) link.speaker = text(l?.speaker);
    if (title) link.title = title;
    const image = assetUrl(text(l?.image), assetBase);
    if (image) link.image = image;
    out.push(link);
  }
  return out;
}

/** One project's response → cards. Drops anything without an id or a title; never throws on odd input. */
export function normalizeProjectPosts(
  project: string,
  body: unknown,
  site?: string,
  assetBase: string = DEFAULT_BASE_URL,
): ProjectPost[] {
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
      moment: /^[a-z0-9-]+$/.test(text(raw.moment)) ? text(raw.moment) : null,
      type: KIND_LABELS[kind] ?? 'Post',
      title,
      summary: text(raw.summary),
      body: resolveBody(text(raw.body), project, assetBase),
      links: normalizeLinks(raw.links, assetBase),
      label: text(raw.label),
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
      datePrecision: precision === 'month' || precision === 'year' ? precision : 'day',
      imageUrl: assetUrl(text(raw.image_url), assetBase),
      imageCaption: text(raw.image_caption),
      videoUrl: assetUrl(text(raw.video_url), assetBase),
      url: postUrl(raw, id, site),
      mentions: normalizeMentions(raw.mentions, site, project),
      topics: normalizeTopics(raw.topics),
      backlinks: normalizeBacklinks(raw.backlinks),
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

/**
 * Which copies are one post. A cross-posted event comes back once per site, each copy with its own id and often its
 * own title ("Best Overall at GISMO" on NYC Map Agent, "NYC Map Agent at the GISMO GeoAI Hackathon" on Octo), so
 * copies of the same moment, kind and date are one; a recurring event on two dates stays two. Articles about one
 * moment can be different pieces (Design Bakery's and Octo's on Black October), so an article also needs the same
 * title. Without a moment, the same kind, date and title.
 */
export function crossPostKey(p: ProjectPost): string {
  const title = p.title.trim().toLowerCase();
  if (!p.moment) return `t|${p.kind}|${p.date ?? ''}|${title}`;
  return `m|${p.moment}|${p.kind}|${p.date ?? ''}${p.kind === 'article' ? `|${title}` : ''}`;
}

/**
 * On Design Bakery every site's posts show, so cross-posted copies are merged (`crossPostKey`): the copy from the
 * project listed first wins (design-bakery first by default). Order is kept.
 */
export function dedupeProjectPosts(posts: ProjectPost[], projectOrder: string[]): ProjectPost[] {
  const rank = (p: ProjectPost) => {
    const i = projectOrder.indexOf(p.project);
    return i < 0 ? projectOrder.length : i;
  };
  const key = crossPostKey;
  const best = new Map<string, ProjectPost>();
  for (const post of posts) {
    const held = best.get(key(post));
    if (!held || rank(post) < rank(held)) best.set(key(post), post);
  }
  return posts.filter((post) => best.get(key(post)) === post);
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
  config?: ProjectPostsConfig | null,
  fetcher: Fetcher = fetch as unknown as Fetcher,
  now: () => number = Date.now,
): Promise<ProjectPost[]> {
  // App runtime reads the durable snapshot. Explicit config remains available to the offline reader tests/tools.
  if (config === undefined) {
    const [{ readProjectPostSnapshots }, { isDataLayerConfigured }] = await Promise.all([
      import('./projectPostSnapshots.js'),
      import('../../services/lib/db.js'),
    ]);
    if (isDataLayerConfigured()) {
      try {
        const snapshot = await readProjectPostSnapshots();
        if (snapshot !== null) return snapshot;
      } catch {
        // If the Octo snapshot is not reachable or has not been seeded yet, preserve the former public feed path.
      }
    }
    config = configFromEnv();
  }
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
        const posts = normalizeProjectPosts(project, await res.json(), config.siteUrls[project], config.baseUrl);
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
  return dedupeProjectPosts(sortProjectPosts(lists.flat()), config.projects);
}

export function clearProjectPostsCache(): void {
  cache.clear();
}
