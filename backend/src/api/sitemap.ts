/**
 * Dynamic `/sitemap.xml` router: merges all static site pages, projects, research papers,
 * case studies, published blog posts, and published Journal stories (`/journal/:project/:slug`).
 * Cached in memory for 5 minutes with graceful fallback to static entries.
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { listBlogPosts } from '../../services/lib/content/blogPosts.js';
import { loadProjectPosts } from '../commandCenter/projectPosts.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const PROJECTS_JSON_PATH = path.join(
  REPO,
  'frontend/src/app/portfolios/endtoend-engineer/engineering/projects.json',
);
const RESEARCH_PAPERS_PATH = path.join(
  REPO,
  'frontend/src/app/modules/research/data/researchPapers.ts',
);
const BLOG_DATA_FALLBACK_PATH = path.join(
  REPO,
  'frontend/src/app/modules/blog/data/blog-data.json',
);

const SITEMAP_TTL_MS = 5 * 60 * 1000;

const STATIC_HEAD_PATHS = ['/', '/about', '/blogs', '/journal', '/research', '/contact'] as const;
const STATIC_TAIL_PATHS = [
  '/case-studies/ekagajpatra',
  '/case-studies/invest-ai',
  '/case-studies/ai-agents/v3',
  '/case-studies/legal-workflow-research',
  '/case-studies/cortex',
  '/case-studies/fossil',
  '/case-studies/fossil/presentation',
  '/case-studies/fossil/evidence',
  '/case-studies/study-os',
  '/case-studies/study-os/presentation',
  '/case-studies/study-os/evidence',
  '/case-studies/fluffy-v4',
  '/ire',
] as const;

type SitemapEntry = {
  loc: string;
  lastmod?: string;
};

const sitemapCache = new Map<string, { at: number; xml: string }>();

function siteOrigin(): string {
  const configured = process.env.SITE_URL?.trim() || process.env.VITE_SITE_URL?.trim();
  return (configured || 'https://www.design-bakery.com').replace(/\/$/, '');
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderXml(entries: SitemapEntry[]): string {
  const body = entries
    .map(({ loc, lastmod }) => {
      const lastmodTag = lastmod ? `\n    <lastmod>${xmlEscape(lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${xmlEscape(loc)}</loc>${lastmodTag}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function readProjectPaths(): string[] {
  try {
    if (!existsSync(PROJECTS_JSON_PATH)) return [];
    const projects = JSON.parse(readFileSync(PROJECTS_JSON_PATH, 'utf8')) as Array<{ slug?: string }>;
    return projects.filter((p) => p.slug).map((p) => `/work/${p.slug}`);
  } catch {
    return [];
  }
}

function readResearchPaperPaths(): string[] {
  try {
    if (!existsSync(RESEARCH_PAPERS_PATH)) return [];
    const text = readFileSync(RESEARCH_PAPERS_PATH, 'utf8');
    const listed =
      /export const RESEARCH_PAPERS:\s*ResearchPaper\[\]\s*=\s*\[([\s\S]*?)\];/.exec(text)?.[1] ?? '';
    return [...listed.matchAll(/PAPER_\d+/g)]
      .map(([name]) => new RegExp(`const ${name}: ResearchPaper = \\{\\s*id: '([^']+)'`).exec(text)?.[1])
      .filter((id): id is string => Boolean(id))
      .map((id) => `/research/papers/${id}`);
  } catch {
    return [];
  }
}

function readFallbackBlogs(): Array<{ numericId?: unknown; id?: unknown; updatedAt?: string; publishedAt?: string }> {
  try {
    if (!existsSync(BLOG_DATA_FALLBACK_PATH)) return [];
    const rows = JSON.parse(readFileSync(BLOG_DATA_FALLBACK_PATH, 'utf8'));
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function formatDate(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return undefined;
  return new Date(ts).toISOString().slice(0, 10);
}

function readStaticBaseEntries(origin: string): SitemapEntry[] {
  const basePath = process.env.SITEMAP_BASE_PATH?.trim() || '/srv/sitemap.xml';
  if (existsSync(basePath)) {
    try {
      const raw = readFileSync(basePath, 'utf8');
      const entries: SitemapEntry[] = [];
      for (const match of raw.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?\s*<\/url>/g)) {
        const loc = match[1].trim();
        const lastmod = match[2]?.trim();
        if (loc) entries.push({ loc, ...(lastmod ? { lastmod } : {}) });
      }
      if (entries.length > 0) return entries;
    } catch {
      // Fall through to repo-derived static paths.
    }
  }

  const paths = [
    ...STATIC_HEAD_PATHS,
    ...readProjectPaths(),
    ...readResearchPaperPaths(),
    ...STATIC_TAIL_PATHS,
  ];
  return paths.map((pathname) => ({ loc: `${origin}${pathname}` }));
}

function addEntry(map: Map<string, SitemapEntry>, entry: SitemapEntry): void {
  const existing = map.get(entry.loc);
  if (!existing) {
    map.set(entry.loc, entry);
    return;
  }
  if (!existing.lastmod && entry.lastmod) {
    existing.lastmod = entry.lastmod;
  }
}

async function buildDynamicSitemapXml(origin: string): Promise<string> {
  const entries = new Map<string, SitemapEntry>();
  for (const baseEntry of readStaticBaseEntries(origin)) {
    addEntry(entries, baseEntry);
  }

  // Merge published blog posts from Octo (or static fallback when Octo is unconfigured/offline).
  let blogAdded = false;
  try {
    const blogs = await listBlogPosts({ includeContent: false, publishedOnly: true });
    for (const blog of blogs) {
      const id = Number(blog.numericId);
      if (!Number.isFinite(id) || id <= 0) continue;
      const lastmod = formatDate(blog.updatedAt ?? blog.publishedAt ?? blog.date);
      addEntry(entries, { loc: `${origin}/blogs/${id}`, ...(lastmod ? { lastmod } : {}) });
      blogAdded = true;
    }
  } catch {
    // Fall back to static blog-data.json below.
  }
  if (!blogAdded) {
    for (const row of readFallbackBlogs()) {
      const id = Number(row.numericId ?? row.id);
      if (!Number.isFinite(id) || id <= 0) continue;
      const lastmod = formatDate(row.updatedAt ?? row.publishedAt);
      addEntry(entries, { loc: `${origin}/blogs/${id}`, ...(lastmod ? { lastmod } : {}) });
    }
  }

  // Merge published Journal stories from Command Center.
  try {
    const posts = await loadProjectPosts();
    for (const post of posts) {
      if (!post.slug) continue;
      const lastmod = formatDate(post.date);
      addEntry(entries, {
        loc: `${origin}/journal/${post.project}/${post.slug}`,
        ...(lastmod ? { lastmod } : {}),
      });
    }
  } catch {
    // Graceful fallback: static + blog entries remain intact.
  }

  return renderXml([...entries.values()]);
}

function buildStaticSitemapXml(origin: string): string {
  const entries = new Map<string, SitemapEntry>();
  for (const baseEntry of readStaticBaseEntries(origin)) {
    addEntry(entries, baseEntry);
  }
  for (const row of readFallbackBlogs()) {
    const id = Number(row.numericId ?? row.id);
    if (!Number.isFinite(id) || id <= 0) continue;
    const lastmod = formatDate(row.updatedAt ?? row.publishedAt);
    addEntry(entries, { loc: `${origin}/blogs/${id}`, ...(lastmod ? { lastmod } : {}) });
  }
  return renderXml([...entries.values()]);
}

export function clearSitemapCache(): void {
  sitemapCache.clear();
}

export async function getSitemapXml(now: () => number = Date.now): Promise<string> {
  const origin = siteOrigin();
  const cached = sitemapCache.get(origin);
  if (cached && now() - cached.at < SITEMAP_TTL_MS) {
    return cached.xml;
  }
  const xml = await buildDynamicSitemapXml(origin);
  sitemapCache.set(origin, { at: now(), xml });
  return xml;
}

export const sitemapRouter = Router();

sitemapRouter.get('/sitemap.xml', async (_req, res) => {
  try {
    const xml = await getSitemapXml();
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).send(xml);
  } catch (err) {
    console.warn(
      '[sitemap] dynamic generation failed, serving static fallback:',
      err instanceof Error ? err.message : err,
    );
    const xml = buildStaticSitemapXml(siteOrigin());
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.status(200).send(xml);
  }
});
