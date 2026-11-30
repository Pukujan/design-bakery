import type { ProjectPost } from '@/lib/latestFeed';
import { JournalSources, JournalStory, JournalTalks } from '../JournalBlocks';
import { Accent, creditOf, longDate, People, PrevNext, Reveal, StoryCta } from './StoryParts';

/**
 * An event (TASK-DB-0170, from the owner's chosen mock): being in the room. A full-bleed photo with a slow zoom, the
 * title over it with its lime serif word, the date and venue, and the result on a lime rule; then who was there, the
 * story's blocks, talks, sources, the posts either side and the call to action.
 */
export function EventStory({ post, posts }: { post: ProjectPost; posts: ProjectPost[] }) {
  const kicker = ['Event', longDate(post), post.venue].filter(Boolean);
  const credit = creditOf(post.imageCaption);
  return (
    <div className="story story-event">
      <section className={`story-hero${post.imageUrl ? '' : ' story-hero-plain'}`}>
        {post.imageUrl ? (
          <img className="story-hero-img" src={post.imageUrl} alt={post.imageCaption || 'Generated image'} decoding="async" />
        ) : null}
        <div className="story-hero-in">
          <p className="story-kicker lab-mono">
            {kicker.map((part) => (
              <span key={part}>{part}</span>
            ))}
          </p>
          <h1 className="story-title">
            <Accent text={post.title} />
          </h1>
          <p className="story-win lab-mono">
            {post.label ? <b>{post.label}</b> : null}
            {post.label ? ' · ' : ''}
            {post.projectName}
          </p>
        </div>
        {credit ? <p className="story-credit lab-mono">{credit}</p> : null}
      </section>

      <div className="story-wrap">
        {post.summary ? (
          <Reveal className="story-col">
            <p className="story-lede">{post.summary}</p>
          </Reveal>
        ) : null}
        <Reveal className="story-col">
          <People post={post} title="Who was there" />
        </Reveal>
        {post.body ? <JournalStory body={post.body} layout="event" /> : null}
        <div className="story-col">
          <JournalTalks links={post.links} />
          <JournalSources links={post.links} />
        </div>
        <PrevNext post={post} posts={posts} />
        <StoryCta />
      </div>
    </div>
  );
}
