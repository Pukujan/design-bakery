/**
 * Server-side Open Graph / link-preview rendering (issue #80, Step E).
 *
 * Rewrites the SPA shell for blog, case-study and /work/<slug> project URLs so link-preview bots and
 * crawlers read a real `<title>` / `og:*` instead of the generic app shell. It is an
 * Express route behind Caddy (the `@ogPreview` matcher in
 * deploy/vps/Caddyfile). It replaced an Edge middleware (`middleware.ts`) from
 * the Vercel days (Vercel is no longer used).
 *
 * The pure HTML/meta builders are copied verbatim from `frontend/src/og/` (the
 * frontend keeps the browser-facing ones); `scripts/test-og-contract.mjs` fails CI
 * if the copies drift.
 *
 * Routing: Caddy sends these paths here from *after* its filesystem handlers, so a
 * real file or a static case-study directory is still served from disk and never
 * reaches this router. See `deploy/vps/Caddyfile`.
 *
 * Fragile area: read `additionals/guidelines/agent-devlog-og-previews.md` before
 * changing the matchers, the caching headers, or the shell fallback.
 */

import { Router, type Request, type Response } from 'express';
import {
  getBlogByNumericId,
  listBlogPosts,
  type BlogPostDto,
} from '../../services/lib/content/blogPosts.js';
import {
  buildBlogListShareHtml,
  buildBlogShareHtml,
  canonicalBlogUrl,
  fetchSpaIndexHtml,
  injectSocialMetaIntoHtmlHead,
  readEdgeSocialEnv,
  resolveShareMeta,
  stripMarkdownForCrawlers,
  SITE_NAME,
  type BlogListShareItem,
  type BlogSharePayload,
} from '../og/blogShareHtml.js';
import { loadProjectPosts, type ProjectPost } from '../commandCenter/projectPosts.js';
import { resolveCaseStudyShareMeta } from '../og/caseStudyShareMeta.js';
import { resolveProjectShareMeta } from '../og/projectShareMeta.js';
import { loadProjects } from '../copilot/knowledge.js';
import { isLinkPreviewCrawler } from '../og/linkPreviewCrawlers.js';
import { DEFAULT_OG_IMAGE_PATH } from '../og/siteSeoDefaults.js';

const PORTFOLIO_PREFIX =
  '(?:endtoend-engineer|legal-workflow-engineer|ai-engineer|forward-deployed-engineer)';

const BLOG_DETAIL_RE = new RegExp(`^/(?:${PORTFOLIO_PREFIX}/)?blogs/(\\d+)/?$`);
const BLOG_LIST_RE = new RegExp(`^/(?:${PORTFOLIO_PREFIX}/)?blogs/?$`);
const CASE_STUDY_RE = /^\/case-studies\/.+/;
const WORK_RE = /^\/work\/([a-z0-9-]+)\/?$/;
const JOURNAL_LIST_RE = /^\/journal\/?$/;
const JOURNAL_DETAIL_RE = /^\/journal\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/;

/**
 * Everything this router owns, handled or not. Must stay a superset of the six
 * regexes above and a subset of the Caddy `@ogPreview` matcher — the router serves
 * the plain shell for anything in here it does not recognise, so the two drifting
 * apart shows up as a 404 rather than as a broken page.
 */
const OG_PREFIX_RE = new RegExp(`^/(?:${PORTFOLIO_PREFIX}/)?blogs(?:/|$)|^/case-studies/|^/work/|^/journal(?:/|$)`);

const BLOG_LIST_DESCRIPTION =
  'Engineering blog on systems design, AI workflows, document intelligence, legal-tech product engineering, and agent architecture.';

const JOURNAL_LIST_DESCRIPTION =
  'Events, news and articles from the studio and its projects: Octo, NYC Map Agent, Owlswift and more.';

/** Where the SPA shell is fetched from — the `web` container over the compose network. */
function shellOrigin(): string {
  const configured = process.env.OG_SHELL_ORIGIN?.trim();
  return (configured || 'http://web:80').replace(/\/$/, '');
}

/**
 * The public origin used for canonical URLs and absolute og:image links. Set from
 * the deploy env; without it the container's own (internal) origin would leak into
 * the tags.
 */
function siteOrigin(): string {
  const configured = process.env.SITE_URL?.trim() || process.env.VITE_SITE_URL?.trim();
  return (configured || 'https://www.design-bakery.com').replace(/\/$/, '');
}

function toSharePayload(blog: BlogPostDto): BlogSharePayload | null {
  const id = Number(blog.numericId);
  if (!Number.isFinite(id) || !blog.title) return null;
  return {
    id,
    title: blog.title,
    excerpt: blog.excerpt,
    content: blog.content,
    coverImageUrl: blog.coverImageUrl,
    thumbnailImageUrl: blog.thumbnailImageUrl,
    author: blog.author,
    date: blog.date,
    seo: blog.seo as BlogSharePayload['seo'],
  };
}

/** Only published posts are shareable — `published_at` is the draft switch. */
async function loadPublishedBlog(numericId: number): Promise<BlogSharePayload | null> {
  try {
    const { blog } = await getBlogByNumericId(numericId);
    if (!blog.publishedAt) return null;
    return toSharePayload(blog);
  } catch {
    return null;
  }
}

async function loadPublishedBlogs(): Promise<BlogSharePayload[]> {
  try {
    const blogs = await listBlogPosts({ includeContent: false, publishedOnly: true });
    return blogs
      .map((blog) => toSharePayload(blog))
      .filter((blog): blog is BlogSharePayload => blog !== null);
  } catch {
    return [];
  }
}

function sendHtml(res: Response, html: string, cacheControl: string): void {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  // One URL, two bodies: the crawler variant carries injected og:* tags, the human
  // variant is the untouched shell. A shared cache must key on the user agent.
  res.setHeader('Vary', 'User-Agent');
  res.status(200).send(html);
}

/**
 * Uncacheable, deliberately, and the same for both variants. The plain shell carries
 * the hashed asset names and must not outlive a deploy; the injected variant is a
 * different body for the same URL, so a shared cache that ignores `Vary` (Cloudflare
 * does, apart from Accept-Encoding) would hand a crawler the human shell or the
 * reverse. `max-age=0` stops such a cache storing either. This is exactly what the
 * SPA fallback already served for these paths, so nothing that was cacheable becomes
 * uncacheable.
 */
const OG_CACHE = 'public, max-age=0, must-revalidate';

/**
 * Serve the SPA shell, with `meta` injected when given. Returns false when the
 * shell itself could not be fetched, so the caller can decide whether a crawler
 * fallback or an error is appropriate.
 */
async function serveShell(
  res: Response,
  meta?: Parameters<typeof injectSocialMetaIntoHtmlHead>[1],
): Promise<boolean> {
  const shell = await fetchSpaIndexHtml(shellOrigin());
  if (!shell) return false;
  if (meta) sendHtml(res, injectSocialMetaIntoHtmlHead(shell, meta), OG_CACHE);
  else sendHtml(res, shell, OG_CACHE);
  return true;
}

/** The plain shell, or the 502 that says the shell itself is unavailable. */
async function serveShellOrUnavailable(res: Response): Promise<void> {
  if (!(await serveShell(res))) await serveShellUnavailable(res);
}

async function serveShellUnavailable(res: Response): Promise<void> {
  res.status(502).json({
    ok: false,
    code: 'SHELL_UNAVAILABLE',
    message: 'The site shell is unavailable.',
  });
}

function blogPathPrefix(pathname: string): string {
  return pathname.replace(/\/blogs(?:\/\d+)?\/?$/, '');
}

async function handleBlogList(req: Request, res: Response): Promise<void> {
  const pathname = req.path;
  const site = siteOrigin();
  const canonicalUrl = canonicalBlogUrl(site);
  const ogImage = `${site}${DEFAULT_OG_IMAGE_PATH}`;

  if (
    await serveShell(res, {
      pageTitle: `Engineering Blog | ${SITE_NAME}`,
      description: BLOG_LIST_DESCRIPTION,
      canonicalUrl,
      ogImage,
      imageAlt: `${SITE_NAME} engineering blog`,
      ogType: 'website',
      siteName: SITE_NAME,
    })
  ) {
    return;
  }

  // Crawler-only static fallback when the SPA shell cannot be fetched.
  if (!isLinkPreviewCrawler(req.get('user-agent') ?? '')) {
    await serveShellUnavailable(res);
    return;
  }

  const posts = await loadPublishedBlogs();
  const prefix = blogPathPrefix(pathname);
  const items: BlogListShareItem[] = posts.map((post) => ({
    id: post.id,
    title: post.title,
    excerpt: post.excerpt,
    date: post.date,
    href: `${site}${prefix}/blogs/${post.id}`,
  }));
  sendHtml(
    res,
    buildBlogListShareHtml({
      pageTitle: `Engineering Blog | ${SITE_NAME}`,
      canonicalUrl,
      ogImage,
      description: BLOG_LIST_DESCRIPTION,
      posts: items,
    }),
    OG_CACHE,
  );
}

async function handleBlogDetail(
  req: Request,
  res: Response,
  numericId: number,
): Promise<void> {
  const site = siteOrigin();
  const canonicalUrl = canonicalBlogUrl(site, numericId);
  const blog = await loadPublishedBlog(numericId);

  if (blog) {
    const meta = await resolveShareMeta(blog, canonicalUrl);
    if (await serveShell(res, { ...meta, ogType: 'article' })) return;
  } else if (await serveShell(res)) {
    // Unknown or unpublished post: the plain shell, exactly as the SPA fallback
    // would serve it (the middleware passed these through untouched).
    return;
  }

  if (!isLinkPreviewCrawler(req.get('user-agent') ?? '')) {
    await serveShellUnavailable(res);
    return;
  }

  if (!blog) {
    await serveShellUnavailable(res);
    return;
  }

  const meta = await resolveShareMeta(blog, canonicalUrl);
  sendHtml(
    res,
    buildBlogShareHtml(
      { ...meta, ogType: 'article' },
      {
        excerpt: meta.description,
        bodyText: blog.content ? stripMarkdownForCrawlers(blog.content) : undefined,
      },
    ),
    OG_CACHE,
  );
}

async function handleCaseStudy(req: Request, res: Response): Promise<void> {
  const meta = resolveCaseStudyShareMeta(req.path, siteOrigin());
  if (meta && (await serveShell(res, meta))) return;
  await serveShellOrUnavailable(res);
}

async function handleWork(res: Response, slug: string): Promise<void> {
  try {
    const project = (await loadProjects()).find((p) => p.slug === slug);
    const meta = project ? resolveProjectShareMeta(project, siteOrigin()) : null;
    if (meta && (await serveShell(res, meta))) return;
  } catch (err) {
    console.warn('[og] work page meta failed:', err instanceof Error ? err.message : err);
  }
  await serveShellOrUnavailable(res);
}

function stripAccentMarkers(text: string): string {
  return text.replace(/\*([^*]+)\*/g, '$1').trim();
}

function absoluteImageUrl(raw: string | null | undefined, site: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) return `${site}${DEFAULT_OG_IMAGE_PATH}`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${site}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

async function handleJournalList(res: Response): Promise<void> {
  const site = siteOrigin();
  const env = readEdgeSocialEnv();
  const meta = {
    pageTitle: `Journal | ${SITE_NAME}`,
    description: JOURNAL_LIST_DESCRIPTION,
    canonicalUrl: `${site}/journal`,
    ogImage: `${site}${DEFAULT_OG_IMAGE_PATH}`,
    imageAlt: `Journal | ${SITE_NAME}`,
    ogType: 'website' as const,
    siteName: SITE_NAME,
    ...env,
  };
  if (await serveShell(res, meta)) return;
  await serveShellUnavailable(res);
}

async function handleJournalDetail(
  req: Request,
  res: Response,
  project: string,
  slug: string,
): Promise<void> {
  const site = siteOrigin();
  const canonicalUrl = `${site}/journal/${project}/${slug}`;
  let post: ProjectPost | undefined;
  try {
    const posts = await loadProjectPosts();
    post = posts.find((p) => p.project === project && p.slug === slug);
  } catch (err) {
    console.warn('[og] journal post lookup failed:', err instanceof Error ? err.message : err);
  }

  if (!post) {
    await serveShellOrUnavailable(res);
    return;
  }

  const cleanTitle = stripAccentMarkers(post.title);
  const description = post.summary?.trim() || cleanTitle;
  const ogImage = absoluteImageUrl(post.imageUrl, site);
  const imageAlt = post.imageCaption?.trim() || cleanTitle;
  const env = readEdgeSocialEnv();
  const meta = {
    pageTitle: `${cleanTitle} | ${SITE_NAME}`,
    description,
    canonicalUrl,
    ogImage,
    imageAlt,
    ogType: 'article' as const,
    publishedTime: post.date ?? undefined,
    author: 'Pujan Bajracharya',
    siteName: SITE_NAME,
    ...env,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: cleanTitle,
      description,
      url: canonicalUrl,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      image: [ogImage],
      ...(post.date ? { datePublished: post.date } : {}),
      author: {
        '@type': 'Person',
        name: 'Pujan Bajracharya',
        url: `${site}/about`,
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: `${site}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${site}${DEFAULT_OG_IMAGE_PATH}`,
        },
      },
    },
  };

  if (await serveShell(res, meta)) return;

  if (!isLinkPreviewCrawler(req.get('user-agent') ?? '')) {
    await serveShellUnavailable(res);
    return;
  }

  sendHtml(
    res,
    buildBlogShareHtml(meta, {
      excerpt: description,
      bodyText: post.body ? stripMarkdownForCrawlers(post.body) : undefined,
    }),
    OG_CACHE,
  );
}

export const ogPreviewRouter = Router();

/**
 * Matched by hand rather than with Express route patterns: the four portfolio
 * prefixes make a regex clearer than four duplicated route strings, and this keeps
 * the matcher identical to the Edge middleware's.
 *
 * This router is *total* over the paths Caddy sends it (the `@ogPreview` matcher in
 * deploy/vps/Caddyfile): a request under one of those prefixes that matches
 * no handler still gets the plain SPA shell rather than Express's 404, because that
 * is what the SPA fallback served before Caddy started routing these paths here.
 */
ogPreviewRouter.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next();
    return;
  }

  const pathname = req.path;

  // The Caddyfile excludes `*.html` from the SPA fallback, so those 404. Caddy answers
  // them before this router; this keeps a direct hit on the API port honest.
  if (/\.html$/i.test(pathname)) {
    next();
    return;
  }

  const detail = pathname.match(BLOG_DETAIL_RE);
  if (detail) {
    void handleBlogDetail(req, res, Number(detail[1]));
    return;
  }
  if (BLOG_LIST_RE.test(pathname)) {
    void handleBlogList(req, res);
    return;
  }
  if (CASE_STUDY_RE.test(pathname)) {
    void handleCaseStudy(req, res);
    return;
  }
  const work = pathname.match(WORK_RE);
  if (work) {
    void handleWork(res, work[1]);
    return;
  }
  const journalDetail = pathname.match(JOURNAL_DETAIL_RE);
  if (journalDetail) {
    void handleJournalDetail(req, res, journalDetail[1], journalDetail[2]);
    return;
  }
  if (JOURNAL_LIST_RE.test(pathname)) {
    void handleJournalList(res);
    return;
  }
  // A path under a blog/case-study prefix this router does not recognise — the SPA
  // fallback's job before, so serve the shell rather than 404.
  if (OG_PREFIX_RE.test(pathname)) {
    void serveShellOrUnavailable(res);
    return;
  }
  next();
});
