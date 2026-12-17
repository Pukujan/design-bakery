import { entityTargetsOf } from '@/lib/journalBody';
import type { ProjectPost } from '@/lib/latestFeed';
import { JournalMentions, JournalRelated, JournalSources, JournalStory, JournalTalks, JournalTopics } from '../JournalBlocks';
import { Accent, CreditLine, PrevNext, storyCover, StoryCta, StoryIntro } from './StoryParts';

/**
 * An event (TASK-DB-0170, the owner's chosen GISMO mock, revised 2026-11-30): being in the room, with nothing that
 * reads like a label. The hero is the photo and the headline only, its one lime serif word; date, place and people
 * live in the prose (the summary opens "On November 14, Jenny Liu and I…"). Then the story's blocks, talks, sources,
 * one plain credit line for the photographers, the posts either side and the call to action.
 */
export function EventStory({ post, posts }: { post: ProjectPost; posts: ProjectPost[] }) {
  return (
    <div className="story-event">
      <header className="story-article-head">
        <h1 className="story-article-title"><Accent text={post.title} /></h1>
        <StoryIntro post={post} />
      </header>
      <div className="story-wrap">
        <JournalStory body={post.body} layout="event" cover={storyCover(post)} videoUrl={post.videoUrl} entities={entityTargetsOf(post)} />
        <div className="story-col">
          <JournalTalks links={post.links} />
          <JournalSources links={post.links} />
          <JournalMentions mentions={post.mentions} />
          <JournalTopics topics={post.topics} />
          <JournalRelated backlinks={post.backlinks} project={post.project} />
          <CreditLine heroCaption={post.imageCaption} body={post.body} />
        </div>
        <PrevNext post={post} posts={posts} />
        <StoryCta />
      </div>
    </div>
  );
}
