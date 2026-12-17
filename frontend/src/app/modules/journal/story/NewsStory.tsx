import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { entityTargetsOf } from '@/lib/journalBody';
import type { ProjectPost } from '@/lib/latestFeed';
import { JournalRelated, JournalSources, JournalStory, JournalTalks, JournalTopics } from '../JournalBlocks';
import { Accent, CreditLine, longDate, PrevNext, Reveal, storyCover, StoryCta, StoryIntro } from './StoryParts';

/**
 * News, stories, updates and goals (TASK-DB-0170, the board's fact sheet): the facts first. The title beside a sheet
 * of what, when, where and who, pinned while the story scrolls; the picture with its credit; then the story's blocks.
 */
export function NewsStory({ post, posts }: { post: ProjectPost; posts: ProjectPost[] }) {
  const rows: [string, React.ReactNode][] = [];
  // On news, stories and updates a label is the post's tag, not a result.
  if (post.label) rows.push(['Tag', post.label]);
  rows.push(['Project', post.projectName]);
  rows.push(['Kind', post.type]);
  if (longDate(post)) rows.push(['Date', longDate(post)]);
  if (post.mentions.length)
    rows.push([
      post.mentions.some((m) => m.kind !== 'person') ? 'People & Partners' : 'People',
      <>
        {post.mentions.map((m, i) => (
          <span key={m.name}>
            {i ? <br /> : null}
            {m.url ? (
              m.url.startsWith('/') ? (
                <Link to={m.url}>{m.name}</Link>
              ) : (
                <a href={m.url} target="_blank" rel="noopener noreferrer">
                  {m.name}
                  <ArrowUpRight className="story-out" size={14} aria-hidden="true" />
                </a>
              )
            ) : (
              m.name
            )}
          </span>
        ))}
      </>,
    ]);
  return (
    <div className="story-news">
      <div className="story-news-grid">
        <Reveal className="story-news-head">
          <h1 className="story-news-title">
            <Accent text={post.title} />
          </h1>
          <StoryIntro post={post} />
        </Reveal>
        <div className="story-news-main">
          <JournalStory body={post.body} layout="news" cover={storyCover(post)} videoUrl={post.videoUrl} entities={entityTargetsOf(post)} />
          <JournalTalks links={post.links} />
          <JournalSources links={post.links} />
          <JournalTopics topics={post.topics} />
          <JournalRelated backlinks={post.backlinks} project={post.project} />
          <CreditLine heroCaption={post.imageCaption} body={post.body} />
        </div>
        <Reveal className="story-sheet">
          <dl>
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
