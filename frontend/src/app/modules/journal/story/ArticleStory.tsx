import { useMemo } from 'react';
import type { ProjectPost } from '@/lib/latestFeed';
import { projectPostHref } from '@/lib/latestFeed';
import { headingsOf, JournalSources, JournalStory, JournalTalks } from '../JournalBlocks';
import { PostLink } from '../JournalRow';
import { Accent, creditOf, longDate, plainText, PrevNext, Reveal, StoryCta } from './StoryParts';

/** The Journal posts an article links to, in the order it links them. */
function linkedPosts(post: ProjectPost, posts: ProjectPost[]): ProjectPost[] {
  const paths = [...post.body.matchAll(/\]\((\/journal\/[a-z0-9-]+\/[a-z0-9-]+)\)/g)].map((m) => m[1]);
  const seen = new Set<string>();
  const out: ProjectPost[] = [];
  for (const path of paths) {
    if (seen.has(path)) continue;
    seen.add(path);
    const [, , project, slug] = path.split('/');
    const hit = posts.find((p) => p.project === project && p.slug === slug && p.id !== post.id);
    if (hit) out.push(hit);
  }
  return out;
}

/**
 * An article (TASK-DB-0170, the board's article page): the argument first. A big title with its lime serif word, the
 * summary as the claim, a wide picture, then the body beside a list of its sections and the Journal posts it cites.
 */
export function ArticleStory({ post, posts }: { post: ProjectPost; posts: ProjectPost[] }) {
  const sections = useMemo(() => headingsOf(post.body), [post.body]);
  const cited = useMemo(() => linkedPosts(post, posts), [post, posts]);
  const credit = creditOf(post.imageCaption);
  return (
    <div className="story story-article">
      <Reveal className="story-article-head">
        <p className="lab-mono story-muted story-meta">
          <span>Article</span>
          <span>{post.projectName}</span>
          {longDate(post) ? <span>{longDate(post)}</span> : null}
        </p>
        <h1 className="story-article-title">
          <Accent text={post.title} />
        </h1>
        {post.summary ? <p className="story-claim">{post.summary}</p> : null}
      </Reveal>

      {post.imageUrl ? (
        <Reveal className="story-article-art">
          <div className="story-art-frame">
            <img src={post.imageUrl} alt={post.imageCaption || 'Generated image'} decoding="async" />
          </div>
          {credit ? <p className="lab-mono story-muted story-art-caption">{credit}</p> : null}
        </Reveal>
      ) : null}

      <div className="story-article-grid">
        {sections.length > 1 ? (
          <nav className="story-toc lab-mono" aria-label="In this article">
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`}>
                {s.text}
              </a>
            ))}
          </nav>
        ) : (
          <span />
        )}
        <div className="story-article-body">
          {post.body ? <JournalStory body={post.body} layout="article" /> : null}
          <JournalTalks links={post.links} />
          <JournalSources links={post.links} />
        </div>
        {cited.length ? (
          <aside className="story-cited">
            <h2 className="lab-mono story-muted">In the Journal</h2>
            {cited.map((p) => {
              const href = projectPostHref(p);
              const inner = (
                <>
                  <b>{plainText(p.title)}</b>
                  <span className="lab-mono story-muted">
                    {p.type} · {p.projectName}
                  </span>
                </>
              );
              return href ? (
                <PostLink key={p.id} href={href} className="story-cited-card">
                  {inner}
                </PostLink>
              ) : (
                <div key={p.id} className="story-cited-card">
                  {inner}
                </div>
              );
            })}
          </aside>
        ) : null}
      </div>

      <div className="story-wrap">
        <PrevNext post={post} posts={posts} />
        <StoryCta />
      </div>
    </div>
  );
}
