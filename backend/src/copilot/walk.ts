/**
 * Moving through the site's lists, as data for the tools (tools.ts): the next or previous paper, post or project of the page the
 * visitor is on, and the next stop of a tour. The model decides when to call them; nothing here reads a visitor's words.
 */
import { blogTime, loadBlogs, loadJournal, loadPapers, loadProjects, projectPath, type BlogSummary, type Paper, type Project } from './knowledge.js';
import { orderProjectsForShowcase } from './projectOrder.js';

export type Stop = { path: string; title: string; kind: 'project' | 'paper' | 'blog' | 'journal'; blurb: string };
type JournalItem = Awaited<ReturnType<typeof loadJournal>>[number];
type Site = { projects: Project[]; papers: Paper[]; blogs: BlogSummary[]; journal: JournalItem[] };

const squash = (text: string) => Array.from(text, (c) => (c.trim() === '' ? ' ' : c)).join('').split(' ').filter(Boolean).join(' ');
/** Without its closing punctuation. */
function trimEnd(text: string): string {
  let out = squash(text);
  while (out && '.!?… '.includes(out.at(-1) as string)) out = out.slice(0, -1);
  return out;
}
/** The start of a text, cut at a sentence end when it can be, at most about `limit` characters. */
export function lead(text: string, limit: number): string {
  const sentences = squash(text).split('. ');
  let out = '';
  for (const sentence of sentences) {
    if (out && `${out}. ${sentence}`.length > limit) break;
    out = out ? `${out}. ${sentence}` : sentence;
    if (out.length >= limit * 0.6) break;
  }
  return out;
}
const projectBlurb = (p: Project, size: number) => [p.tagline, lead(p.description, size)].filter(Boolean).map(trimEnd).join('. ');

const newestBlog = (blogs: BlogSummary[]) => [...blogs].sort((a, b) => blogTime(b) - blogTime(a))[0];
const newestPaper = (papers: Paper[]) => [...papers].sort((a, b) => b.submitted.localeCompare(a.submitted))[0];

async function site(includeJournal = false): Promise<Site> {
  const [projects, papers, blogs, journal] = await Promise.all([loadProjects(), loadPapers(), loadBlogs(), includeJournal ? loadJournal() : Promise.resolve([])]);
  return { projects, papers, blogs, journal };
}

const journalPath = (item: JournalItem) => ({
  path: item.path,
  title: item.title,
  kind: 'journal' as const,
  blurb: lead(item.summary || item.body, 120),
});

/** The tour, in order: shipped projects, the newest approved paper, the newest post, then the remaining projects. */
export function tourStops(s: Site): Stop[] {
  const asStop = (p: Project): Stop => ({ path: projectPath(p), title: p.title, kind: 'project', blurb: projectBlurb(p, 110) });
  const stops = s.projects.filter((p) => p.category === 'shipped').map(asStop);
  const paper = newestPaper(s.papers.filter((p) => p.status === 'approved'));
  if (paper) stops.push({ path: `/research/papers/${paper.id}`, title: paper.title, kind: 'paper', blurb: lead(paper.abstract, 120) });
  const blog = newestBlog(s.blogs);
  if (blog) stops.push({ path: `/blogs/${blog.id}`, title: blog.title, kind: 'blog', blurb: lead(blog.excerpt, 120) });
  stops.push(...s.projects.filter((p) => p.category !== 'shipped').map(asStop));
  return stops;
}

/**
 * The first stop of the tour the visitor has not been taken to yet. `seen` is the pages they have been on in this conversation
 * (the page sends them), so a project only named from the work list is still a stop: on 2026-11-27 the copilot named Maybe
 * from the list, and a tour keyed on names would then have skipped the one project it had just recommended. Without `seen`
 * (an older page), a stop already named in `said` counts as visited, as before.
 */
export async function nextTourStop(said: string, seen?: string[], here?: string): Promise<{ stop: Stop; after?: Stop } | null> {
  const stops = tourStops(await site());
  const visited = seen ? new Set([...seen, here ?? ''].map((path) => path.split('#')[0])) : null;
  const heard = said.toLowerCase();
  const done = (stop: Stop) => (visited ? visited.has(stop.path) : heard.includes(stop.title.toLowerCase()));
  const at = stops.findIndex((stop) => !done(stop));
  if (at < 0) return null;
  const after = stops.slice(at + 1).find((stop) => !done(stop));
  return { stop: stops[at], after };
}

/** The list the visitor is in, as stops in page order, and where they are in it (-1 on the list page itself). */
function listAround(s: Site, path: string): { items: Stop[]; at: number; noun: string; other: string } | null {
  const withoutHash = path.split('#')[0];
  const [pathname, search = ''] = withoutHash.split('?');
  const parts = pathname.split('/').filter(Boolean);
  const [top, ...rest] = parts;
  if (top === 'research' && (parts.length === 1 || (rest[0] === 'papers' && parts.length <= 3))) {
    const items = s.papers.map((p): Stop => ({ path: `/research/papers/${p.id}`, title: p.title, kind: 'paper', blurb: lead(p.abstract, 120) }));
    return { items, at: parts.length === 3 ? items.findIndex((i) => i.path === path.split('#')[0]) : -1, noun: 'paper', other: 'the blog or the projects' };
  }
  if (top === 'work' && parts.length === 2) {
    const items = orderProjectsForShowcase(s.projects).map((p): Stop => ({ path: projectPath(p), title: p.title, kind: 'project', blurb: projectBlurb(p, 100) }));
    return { items, at: items.findIndex((i) => i.path === `/work/${parts[1]}`), noun: 'project', other: 'the research or the blog' };
  }
  if (top === 'blogs' && parts.length <= 2) {
    const items = s.blogs.map((b): Stop => ({ path: `/blogs/${b.id}`, title: b.title, kind: 'blog', blurb: lead(b.excerpt, 120) }));
    return { items, at: parts.length === 2 ? items.findIndex((i) => i.path === `/blogs/${parts[1]}`) : -1, noun: 'post', other: 'the research or the projects' };
  }
  if (top === 'journal' && parts.length <= 3) {
    let tab = new URLSearchParams(search).get('tab');
    if (!tab && parts.length === 3) tab = s.journal.find((item) => item.path === `/${parts.join('/')}`)?.tab ?? null;
    if (!tab && parts.length === 1) tab = (['events', 'news', 'releases'] as const).find((candidate) => s.journal.some((item) => item.tab === candidate)) ?? null;
    const items = s.journal.filter((item) => !tab || item.tab === tab).map(journalPath);
    const at = parts.length === 3 ? items.findIndex((item) => item.path === `/${parts.join('/')}`) : -1;
    return { items, at, noun: 'Journal story', other: 'the blog, research or projects' };
  }
  return null;
}

/** The item next to the page `path` in its list: `stop` to open, or `end` when there is none that way, or null when `path` is in no list. */
export async function neighbour(path: string, dir: 1 | -1): Promise<{ stop: Stop; after?: Stop } | { end: string } | null> {
  const list = listAround(await site(path.split('#')[0].startsWith('/journal')), path);
  if (!list || !list.items.length) return null;
  const to = list.at + dir;
  if (to < 0 || to >= list.items.length) {
    return { end: dir > 0 ? `That was the last ${list.noun}. Offer to go to ${list.other}.` : `This is the first ${list.noun}. Offer to take them through the others with next.` };
  }
  return { stop: list.items[to], after: dir > 0 ? list.items[to + 1] : undefined };
}

/**
 * The projects AI Pujan has already named on this call, in the order first named. On 2026-11-27 Maybe was pitched five times in
 * one call ("a voice helper that goes through a form with you line by line"), once per turn: the model is told which ones it has
 * covered so the next turn says something new or moves on. A title counts as a whole word with its own capitals.
 */
export function namedProjects(said: string, titles: string[]): string[] {
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return titles
    .map((title) => ({ title, at: said.search(new RegExp(`(^|[^\\p{L}\\p{N}])${escape(title)}(?![\\p{L}\\p{N}])`, 'u')) }))
    .filter((hit) => hit.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map((hit) => hit.title);
}

/** The note a call turn carries about projects already described, or '' when there are none. */
export async function describedNote(said: string): Promise<string> {
  const named = namedProjects(said, (await loadProjects().catch(() => [])).map((p) => p.title));
  return named.length ? `\n[On this call you have already described: ${named.join(', ')}. Do not pitch them again.]` : '';
}
