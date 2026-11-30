import { useEffect, useMemo, useState } from 'react';
import { getAuthApiBaseUrl } from './adminToken';
import { sectionOf, type PostSection, type ProjectPost } from './latestFeed';

export type { ProjectPost };

/**
 * The owner's project posts (Octo, NYC Map Agent, Owlswift...), read from the command center by this site's
 * API (GET /api/public/project-posts), which holds any key. No API, an error, or an unset command center all
 * give an empty list: the pages then show this site's own posts only. Fetched once per page load.
 */
let pending: Promise<ProjectPost[]> | null = null;

function isProjectPost(value: unknown): value is ProjectPost {
  const post = value as Partial<ProjectPost> | null;
  return Boolean(post && typeof post.id === 'string' && typeof post.title === 'string' && typeof post.project === 'string');
}

/** Fields an older API did not send get their empty value, so pages never read undefined. */
function withDefaults(post: ProjectPost): ProjectPost {
  return {
    ...post,
    slug: post.slug ?? null,
    kind: post.kind ?? 'post',
    body: post.body ?? '',
    label: post.label ?? '',
    links: Array.isArray(post.links) ? post.links : [],
    mentions: Array.isArray(post.mentions) ? post.mentions : [],
  };
}

export function loadProjectPosts(): Promise<ProjectPost[]> {
  if (pending) return pending;
  const base = getAuthApiBaseUrl();
  pending = base
    ? fetch(`${base}/api/public/project-posts`)
        .then((res) => (res.ok ? (res.json() as Promise<{ ok?: boolean; posts?: unknown }>) : null))
        .then((body) =>
          body?.ok && Array.isArray(body.posts)
            ? body.posts.filter(isProjectPost).map(withDefaults)
            : [],
        )
        .catch(() => [])
    : Promise.resolve([]);
  return pending;
}

export function useProjectPosts(): { posts: ProjectPost[]; isLoading: boolean } {
  const [state, setState] = useState<{ posts: ProjectPost[]; isLoading: boolean }>({ posts: [], isLoading: true });
  useEffect(() => {
    let live = true;
    void loadProjectPosts().then((posts) => {
      if (live) setState({ posts, isLoading: false });
    });
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/** The posts of one section (Events, News, or the articles in Writing), newest first as the API sends them. */
export function useSectionPosts(section: PostSection): { posts: ProjectPost[]; isLoading: boolean } {
  const { posts, isLoading } = useProjectPosts();
  const inSection = useMemo(() => posts.filter((post) => sectionOf(post.kind) === section), [posts, section]);
  return { posts: inSection, isLoading };
}
