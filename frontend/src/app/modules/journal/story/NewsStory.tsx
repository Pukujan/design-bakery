import { ArrowUpRight } from 'lucide-react';
import type { ProjectPost } from '@/lib/latestFeed';
import { JournalSources, JournalStory, JournalTalks } from '../JournalBlocks';
import { Accent, creditOf, longDate, PrevNext, Reveal, StoryCta } from './StoryParts';

/**
 * News, stories, updates and goals (TASK-DB-0170, the board's fact sheet): the facts first. The title beside a sheet
 * of what, when, where and who, pinned while the story scrolls; the picture with its credit; then the story's blocks.
 */
export function NewsStory({ post, posts }: { post: ProjectPost; posts: ProjectPost[] }) {
  const credit = creditOf(post.imageCaption);
  const rows: [string, React.ReactNode][] = [];
  // On news, stories and updates a label is the post's tag, not a result.
  if (post.label) rows.push(['Tag', post.label]);
  rows.push(['Project', post.projectName]);
  rows.push(['Kind', post.type]);
  if (longDate(post)) rows.push(['Date', longDate(post)]);
  if (post.venue) rows.push(['Venue', post.venue]);
  if (post.mentions.length)
    rows.push([
      'People',
      <>
        {post.mentions.map((m, i) => (
          <span key={m.name}>
            {i ? <br /> : null}
            {m.url ? (
              <a href={m.url} target="_blank" rel="noopener noreferrer">
                {m.name}
                <ArrowUpRight className="story-out" size={14} aria-hidden="true" />
              </a>
            ) : (
              m.name
            )}
          </span>
        ))}
      </>,
    ]);
  return (
    <div className="story story-news">
      <div className="story-news-grid">
        <Reveal className="story-news-head">
          <h1 className="story-news-title">
            <Accent text={post.title} />
          </h1>
          {post.summary ? <p className="story-claim">{post.summary}</p> : null}
        </Reveal>
        <div className="story-news-main">
          {post.imageUrl ? (
            <Reveal className="story-news-figure">
              <div className="story-art-frame">
                <img src={post.imageUrl} alt={post.imageCaption || 'Generated image'} decoding="async" />
              </div>
              {post.imageCaption ? <p className="lab-mono story-muted story-art-caption">{post.imageCaption}</p> : null}
              {!post.imageCaption && credit ? <p className="lab-mono story-muted story-art-caption">{credit}</p> : null}
            </Reveal>
          ) : null}
          {post.body ? <JournalStory body={post.body} layout="news" /> : null}
          <JournalTalks links={post.links} />
          <JournalSources links={post.links} />
        </div>
        <Reveal className="story-sheet">
          <dl className="lab-mono">
            {rows.map(([label, value]) => (
              <div key={label} className="story-sheet-row">
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
      <div className="story-wrap">
        <PrevNext post={post} posts={posts} />
        <StoryCta />
      </div>
    </div>
  );
}
