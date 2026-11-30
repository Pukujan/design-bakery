import type { ProjectPost } from '@/lib/latestFeed';
import { JournalSources, JournalStory, JournalTalks } from '../JournalBlocks';
import { Accent, CreditLine, PrevNext, Reveal, StoryCta } from './StoryParts';

/**
 * An event (TASK-DB-0170, the owner's chosen GISMO mock, revised 2026-11-30): being in the room, with nothing that
 * reads like a label. The hero is the photo and the headline only, its one lime serif word; date, place and people
 * live in the prose (the summary opens "On November 14, Jenny Liu and I…"). Then the story's blocks, talks, sources,
 * one plain credit line for the photographers, the posts either side and the call to action.
 */
export function EventStory({ post, posts }: { post: ProjectPost; posts: ProjectPost[] }) {
  return (
    <div className="story story-event">
      <section className={`story-hero${post.imageUrl ? '' : ' story-hero-plain'}`}>
        {post.imageUrl ? <img className="story-hero-img" src={post.imageUrl} alt={post.imageCaption || 'Generated image'} decoding="async" /> : null}
        <h1 className="story-title">
          <Accent text={post.title} />
        </h1>
      </section>

      <div className="story-wrap">
        {post.summary ? (
          <Reveal className="story-col">
            <p className="story-lede">{post.summary}</p>
          </Reveal>
        ) : null}
        {post.body ? <JournalStory body={post.body} layout="event" /> : null}
        <div className="story-col">
          <JournalTalks links={post.links} />
          <JournalSources links={post.links} />
          <CreditLine heroCaption={post.imageCaption} body={post.body} />
        </div>
        <PrevNext post={post} posts={posts} />
        <StoryCta />
      </div>
    </div>
  );
}
