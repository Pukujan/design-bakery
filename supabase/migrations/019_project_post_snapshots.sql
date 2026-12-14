-- Durable, site scoped copies of the public Command Center Journal feed.
create table if not exists public.project_post_snapshots (
  project text primary key check (project ~ '^[a-z0-9-]+$'),
  posts jsonb not null check (jsonb_typeof(posts) = 'array'),
  post_count integer not null check (post_count >= 0),
  fetched_at timestamptz not null,
  sync_started_at timestamptz not null,
  source_url text not null
);
