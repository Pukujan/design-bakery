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
  mentions: { name: string; url: string | null; kind?: string; role?: string; org?: string }[];
  /** Where an event took place, when the command center gives it. */
  venue: string;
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

/** Which part of the Journal a command-center post belongs to: Events, News or Articles. Partner posts ("built
 * with" cross-posts) have none. The owner's own blog (Writing) is separate and never holds these. */
export type PostSection = 'events' | 'news' | 'articles';

export function sectionOf(kind: string): PostSection | null {
  if (kind === 'event') return 'events';
  if (kind === 'article') return 'articles';
  if (kind === 'news' || kind === 'story' || kind === 'update' || kind === 'goal') return 'news';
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

export type TextPart = { text: string; url: string | null };

/**
 * A summary split so each name it mentions can be its own link (people are named with their LinkedIn).
 * Longer names first, so "Jenny Liu" wins over "Jenny"; names without a link stay plain text.
 */
export function linkMentions(text: string, mentions: { name: string; url: string | null }[]): TextPart[] {
  const named = mentions.filter((m) => m.url && m.name).sort((a, b) => b.name.length - a.name.length);
  let parts: TextPart[] = [{ text, url: null }];
  for (const mention of named) {
    parts = parts.flatMap((part) => {
      if (part.url || !part.text.includes(mention.name)) return [part];
      return part.text
        .split(mention.name)
        .flatMap((piece, i) => (i === 0 ? [piece] : [mention.name, piece]))
        .map((piece, i) => ({ text: piece, url: i % 2 === 1 ? mention.url : null }))
        .filter((p) => p.text);
    });
  }
  return parts;
}
