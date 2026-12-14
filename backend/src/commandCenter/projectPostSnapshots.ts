/** Durable public Journal copies. Each configured project has its own row; visitors never fetch the source feed. */
import { dbQueryAll, isDataLayerConfigured } from '../../services/lib/db.js';
import { configFromEnv, normalizeProjectPosts, sortProjectPosts, dedupeProjectPosts, type ProjectPost } from './projectPosts.js';
import { validateProjectPostFeed } from './projectPostValidation.js';

const INTERVAL_MS = 60_000;
const TIMEOUT_MS = 8_000;
const DB_READ_TIMEOUT_MS = 2_500;
const CACHE_MS = 60_000;
let running: Promise<unknown> | null = null;
let cachedPosts: ProjectPost[] | null = null;
let cachedAt = 0;

type SnapshotRow = { project: string; posts: ProjectPost[]; fetched_at: string; sync_started_at: string; post_count: number };

export async function readProjectPostSnapshots(): Promise<ProjectPost[] | null> {
  const config = configFromEnv();
  if (!config || !isDataLayerConfigured()) return [];
  if (cachedAt && Date.now() - cachedAt < CACHE_MS) return cachedPosts;
  const previous = cachedPosts;
  try {
    const read = dbQueryAll<SnapshotRow>(
      'select project, posts, fetched_at, sync_started_at, post_count from public.project_post_snapshots where project = any($1::text[])',
      [config.projects],
    );
    let timeout: ReturnType<typeof setTimeout>;
    const rows = await Promise.race([read, new Promise<never>((_, reject) => {
      timeout = setTimeout(() => reject(new Error('Journal snapshot read timed out')), DB_READ_TIMEOUT_MS);
      timeout.unref();
    })]).finally(() => clearTimeout(timeout));
    if (previous !== cachedPosts) return cachedPosts;
    if (!rows.length) return null;
    const byProject = new Map(rows.map((row) => [row.project, Array.isArray(row.posts) ? row.posts : []]));
    cachedPosts = dedupeProjectPosts(sortProjectPosts(config.projects.flatMap((project) => byProject.get(project) ?? [])), config.projects);
    cachedAt = Date.now();
    return cachedPosts;
  } catch {
    // Retry a cold miss on the next request instead of caching an outage as an empty Journal.

    if (cachedPosts !== null) cachedAt = Date.now();
    return cachedPosts;
  }
}

async function syncOne(project: string, baseUrl: string, siteUrl?: string, apiKey?: string): Promise<ProjectPost[] | null> {
  const startedAt = new Date().toISOString();
  const url = `${baseUrl}/api/sites/${project}/posts`;
  const headers: Record<string, string> = { accept: 'application/json' };
  if (apiKey) headers.authorization = `Bearer ${apiKey}`;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Command Center returned HTTP ${response.status} for ${project}`);
  const raw = validateProjectPostFeed(project, await response.json());
  // Normalize into the explicit public card shape. Consent/profile internals and any future source fields are discarded.
  const posts = normalizeProjectPosts(project, { posts: raw }, siteUrl, baseUrl);
  if (posts.length !== raw.length) throw new Error(`Could not normalize the complete ${project} feed`);
  const fetchedAt = new Date().toISOString();
  // One statement atomically replaces the full snapshot. The started timestamp prevents an older, slower request
  // from overwriting a newer successful refresh. A failed fetch/validation never reaches this write.
  const written = await dbQueryAll<{ project: string }>(
    `insert into public.project_post_snapshots (project, posts, post_count, fetched_at, sync_started_at, source_url)
     values ($1, $2::jsonb, $3, $4::timestamptz, $5::timestamptz, $6)
     on conflict (project) do update set posts = excluded.posts, post_count = excluded.post_count,
       fetched_at = excluded.fetched_at, sync_started_at = excluded.sync_started_at, source_url = excluded.source_url
     where public.project_post_snapshots.sync_started_at <= excluded.sync_started_at returning project`,
    [project, JSON.stringify(posts), posts.length, fetchedAt, startedAt, url],
  );
  return written.length ? posts : null;
}

export async function syncProjectPostSnapshots(): Promise<{ projects: Record<string, number>; syncedAt: string }> {
  const config = configFromEnv();
  if (!config || !isDataLayerConfigured()) throw new Error('Journal snapshot sync is not configured');
  const result: Record<string, number> = {};
  const failures: string[] = [];
  const refreshed: ProjectPost[] = [];
  for (const project of config.projects) {
    try {
      const posts = await syncOne(project, config.baseUrl, config.siteUrls[project], config.apiKey);
      if (!posts) throw new Error('A newer snapshot already exists');
      result[project] = posts.length;
      refreshed.push(...posts);
    } catch (error) {
      failures.push(`${project}: ${error instanceof Error ? error.message.slice(0, 140) : 'sync failed'}`);
    }
  }
  if (failures.length) throw new Error(`Journal snapshot sync incomplete (${failures.join('; ')})`);
  // Publish a complete committed generation directly. A slow database read cannot erase it.
  cachedPosts = dedupeProjectPosts(sortProjectPosts(refreshed), config.projects);
  cachedAt = Date.now();
  return { projects: result, syncedAt: new Date().toISOString() };
}

export async function projectPostSnapshotStatus(): Promise<{ configured: boolean; projects: Array<{ project: string; count: number; fetchedAt: string; syncStartedAt: string }> }> {
  const config = configFromEnv();
  if (!config || !isDataLayerConfigured()) return { configured: false, projects: [] };
  const rows = await dbQueryAll<{ project: string; post_count: number; fetched_at: string; sync_started_at: string }>(
    'select project, post_count, fetched_at, sync_started_at from public.project_post_snapshots where project = any($1::text[]) order by project',
    [config.projects],
  );
  return { configured: true, projects: rows.map((r) => ({ project: r.project, count: Number(r.post_count), fetchedAt: r.fetched_at, syncStartedAt: r.sync_started_at })) };
}

export function startProjectPostSnapshotScheduler(): void {
  if (!isDataLayerConfigured() || configFromEnv() === null) return;
  const tick = () => {
    if (running) return;
    running = syncProjectPostSnapshots()
      .then((r) => console.log(`[journal] snapshot refreshed ${JSON.stringify(r.projects)}`))
      .catch((e) => console.warn('[journal] snapshot refresh failed; keeping last good copy:', e instanceof Error ? e.message.slice(0, 180) : 'unknown'))
      .finally(() => { running = null; });
  };
  setTimeout(tick, 1_000).unref();
  setInterval(tick, INTERVAL_MS).unref();
}
