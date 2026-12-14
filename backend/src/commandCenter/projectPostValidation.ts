/** Reject an incomplete feed as a whole so snapshots are only ever replaced by complete public responses. */
export function validateProjectPostFeed(project: string, body: unknown): unknown[] {
  if (!body || typeof body !== 'object' || (body as { site?: unknown }).site !== project || !Array.isArray((body as { posts?: unknown }).posts)) {
    throw new Error(`Invalid public feed envelope for ${project}`);
  }
  const raw = (body as { posts: unknown[] }).posts;
  const ids = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') throw new Error(`Invalid post in ${project} feed`);
    const row = item as Record<string, unknown>;
    if ((row.status !== undefined && row.status !== 'published') || row.id == null || typeof row.title !== 'string' || !row.title.trim()) throw new Error(`Incomplete post in ${project} feed`);
    const id = String(row.id);
    if (ids.has(id)) throw new Error(`Duplicate post id in ${project} feed`);
    ids.add(id);
  }
  return raw;
}
