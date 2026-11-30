/**
 * The "latest" feed: Design Bakery's own blog posts and the owner's project posts (command center) as one
 * list of cards. Pure, so scripts/test-project-posts.mjs can check it with plain Node.
 */

/** A post from another project, as GET /api/public/project-posts returns it. */
export type ProjectPost = {
  id: string;
  slug: string | null;
  project: string;
  projectName: string;
  /** event, news, article, story, goal, update, partner */
  kind: string;
  /** The happening a cross-posted post is about; copies share it. */
  moment: string | null;
  type: string;
  title: string;
  summary: string;
  /** Markdown; empty when the post has none. */
  body: string;
  /** The post's own links: talks (`role: "talk"`) become talk cards, the rest its sources. */
  links: { label: string; url: string; role?: string; speaker?: string; title?: string; image?: string }[];
  /** An award, a time or a tag, depending on the site. */
  label: string;
  date: string | null;
  datePrecision: 'day' | 'month' | 'year';
  imageUrl: string | null;
  /** Caption and credit of the picture; empty for a generated one. */
  imageCaption: string;
  url: string | null;
  /** People and partners the post names, with their public link or null. */
  mentions: { name: string; url: string | null; kind?: string }[];
};

export type FeedBlog = {
  id: number;
  title: string;
  excerpt?: string;
  category?: string;
  date: string;
  publishedAt?: string;
  thumbnailImageUrl?: string;
  coverImageUrl?: string;
};

export type FeedItem = {
  key: string;
  /** Project name or blog category. */
  tag: string;
  /** Article, Story, Event, Update... */
  type: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  /** In-site path for a blog post, an absolute URL for a project post, null when it has no address. */
  href: string | null;
  external: boolean;
  /** Sort key, ms since epoch; 0 when unknown. */
  at: number;
  /** The project's id for project posts, null for this site's blog. */
  project: string | null;
};

function timeOf(value: string | null | undefined): number {
  if (!value) return 0;
  const t = Date.parse(value);
  return Number.isNaN(t) ? 0 : t;
}

export function blogToFeedItem(
  blog: FeedBlog,
  categoryLabel: (category: string | undefined) => string,
  blogPath: (id: number) => string,
): FeedItem {
  return {
    key: `blog-${blog.id}`,
    tag: categoryLabel(blog.category),
    type: 'Article',
    title: blog.title,
    summary: blog.excerpt ?? '',
    imageUrl: blog.thumbnailImageUrl || blog.coverImageUrl || null,
    href: blogPath(blog.id),
    external: false,
    at: timeOf(blog.publishedAt) || timeOf(blog.date),
    project: null,
  };
}

/**
 * Which part of the Journal a command-center post belongs to: events to Events, news to News, articles and stories to
 * Articles. Goals, updates and partner posts are in no tab (owner, via the command-center session, 2026-11-30). The
 * owner's own blog (Writing) is separate and never holds these.
 */
export type PostSection = 'events' | 'news' | 'articles';

export function sectionOf(kind: string): PostSection | null {
  if (kind === 'event') return 'events';
  if (kind === 'news') return 'news';
  if (kind === 'article' || kind === 'story') return 'articles';
  return null;
}

/** A post's address: its page on its own project's site, else its Journal page here, else none. */
export function projectPostHref(post: Pick<ProjectPost, 'url' | 'project' | 'slug'>): string | null {
  if (post.url) return post.url;
  return post.slug ? `/journal/${post.project}/${post.slug}` : null;
}

export const isExternalHref = (href: string) => /^https?:\/\//.test(href);

export function projectPostToFeedItem(post: ProjectPost): FeedItem {
  const href = projectPostHref(post);
  return {
    key: `project-${post.project}-${post.id}`,
    tag: post.projectName,
    type: post.type,
    title: post.title.replace(/\*([^*]+)\*/g, '$1'),
    summary: post.summary,
    imageUrl: post.imageUrl,
    href,
    external: Boolean(href && isExternalHref(href)),
    at: timeOf(post.date),
    project: post.project,
  };
}

/**
 * Newest first, with ties and undated items kept in the order given. When both kinds exist, the list keeps at
 * least `minEach` of each (or all there are), so the strip always shows the mix rather than whichever source
 * posted most lately.
 */
export function mergeFeed(blogs: FeedItem[], projects: FeedItem[], limit = 5, minEach = 2): FeedItem[] {
  const all = [...blogs, ...projects]
    .map((item, index) => ({ item, index }))
    .sort((a, b) => b.item.at - a.item.at || a.index - b.index)
    .map(({ item }) => item);
  const top = all.slice(0, limit);
  for (const pool of [blogs, projects]) {
    const need = Math.min(minEach, pool.length);
    const waiting = all.filter((item) => pool.includes(item) && !top.includes(item));
    while (top.filter((item) => pool.includes(item)).length < need && waiting.length) {
      let drop = top.length - 1;
      while (drop >= 0 && pool.includes(top[drop])) drop -= 1;
      if (drop < 0) break;
      top.splice(drop, 1);
      top.push(waiting.shift()!);
    }
  }
  return top.sort((a, b) => all.indexOf(a) - all.indexOf(b));
}

/** "Jan 27" for a post dated to the day; nothing for a month or a year (the month heading says it). */
export function shortDate(post: Pick<ProjectPost, 'date' | 'datePrecision'>): string {
  if (!post.date || post.datePrecision !== 'day') return '';
  const at = new Date(`${post.date}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return '';
  return at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export type MonthGroup<T> = { key: string; heading: string; posts: T[] };

/**
 * A Journal list in plain month groups ("January 2027"), in the order the posts come (newest first); posts without a
 * date go last, under "Not dated".
 */
export function groupByMonth<T extends Pick<ProjectPost, 'date'>>(posts: T[]): MonthGroup<T>[] {
  const groups: MonthGroup<T>[] = [];
  const undated: T[] = [];
  for (const post of posts) {
    const month = /^(\d{4})-(\d{2})/.exec(post.date ?? '');
    if (!month) {
      undated.push(post);
      continue;
    }
    const key = `${month[1]}-${month[2]}`;
    let group = groups.find((g) => g.key === key);
    if (!group) {
      const heading = new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
      group = { key, heading, posts: [] };
      groups.push(group);
    }
    group.posts.push(post);
  }
  if (undated.length) groups.push({ key: 'undated', heading: 'Not dated', posts: undated });
  return groups;
}
