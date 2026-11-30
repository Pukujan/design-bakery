import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useProjectPosts } from '@/lib/projectPosts';
import { sectionOf } from '@/lib/latestFeed';
import { PageSeo } from '@/seo/PageSeo';
import { SITE_NAME } from '@/seo/siteSeoDefaults';
import { ArticleStory } from './story/ArticleStory';
import { EventStory } from './story/EventStory';
import { NewsStory } from './story/NewsStory';
import { plainText, ReadingProgress } from './story/StoryParts';
import '@/modules/lab/lab.css';
import '@/modules/blog/public/list/writing.css';
import '@/modules/lab/post.css';
import './journal.css';
import './story/story.css';

/**
 * /journal/<project>/<slug> (TASK-DB-0170): a Journal story, laid out by what it is (the owner's picks on the
 * story-page board): an event leads with the room (EventStory), an article with the argument (ArticleStory), news,
 * stories, updates and goals with the facts (NewsStory). Bodies follow the conventions shared with the command center
 * (`lib/journalBody.ts`). Back goes to the post's tab of the Journal.
 */
export function JournalPostPage() {
  const { project, slug } = useParams<{ project: string; slug: string }>();
  const { posts, isLoading } = useProjectPosts();
  const post = posts.find((p) => p.project === project && p.slug === slug);
  const part = post ? sectionOf(post.kind) : null;
  const back = part ? `/journal?tab=${part}` : '/journal';

  if (!post) {
    return (
      <article className="writing post">
        <Link to="/journal" className="post-back">
          ← Journal
        </Link>
        <p className="writing-empty">{isLoading ? 'Loading' : 'This post is not here.'}</p>
      </article>
    );
  }

  // Stories sit under Articles and read like one; news (and a goal or update reached by its address) gets the fact sheet.
  const Layout = post.kind === 'event' ? EventStory : post.kind === 'article' || post.kind === 'story' ? ArticleStory : NewsStory;
  return (
    <article className="journal-post">
      <PageSeo
        title={`${plainText(post.title)} | ${SITE_NAME}`}
        description={post.summary || plainText(post.title)}
        canonicalPath={`/journal/${post.project}/${post.slug}`}
        ogImage={post.imageUrl ?? undefined}
        imageAlt={post.imageCaption || plainText(post.title)}
      />
      <ReadingProgress />
      <Link to={back} className="story-back">
        <ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true" />
        Journal
      </Link>
      <Layout post={post} posts={posts} />
    </article>
  );
}
