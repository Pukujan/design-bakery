import { PageSeo } from '@/seo/PageSeo';
import { JOURNAL_PAGE_SEO } from '@/seo/pageSeoConfig';
import { FlowText } from '@/modules/lab/FlowText';
import { useSectionPosts } from '@/lib/projectPosts';
import type { PostSection } from '@/lib/latestFeed';
import { JournalRow } from './JournalRow';
import '@/modules/lab/lab.css';
import '@/modules/blog/public/list/writing.css';
import './journal.css';

const PARTS: { id: PostSection; label: string }[] = [
  { id: 'events', label: 'Events' },
  { id: 'news', label: 'News' },
  { id: 'articles', label: 'Articles' },
];

function JournalPart({ id, label }: { id: PostSection; label: string }) {
  const { posts } = useSectionPosts(id);
  if (!posts.length) return null;
  return (
    <section id={id} className="journal-part" aria-labelledby={`journal-${id}`}>
      <h2 id={`journal-${id}`} className="journal-head lab-mono">
        <span>{label}</span>
        <span className="journal-count">({posts.length})</span>
      </h2>
      <ol className="writing-list">
        {posts.map((post, index) => (
          <li key={`${post.project}-${post.id}`}>
            <JournalRow post={post} index={index} showLabel={id === 'events'} />
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * /journal (TASK-DB-0170): the open side of the studio, from the owner's command center across every project:
 * events attended and won, news, and articles. Separate from Writing, which is the owner's personal blog.
 */
export function JournalPage() {
  const { posts, isLoading } = useSectionPosts('events');
  const news = useSectionPosts('news').posts;
  const articles = useSectionPosts('articles').posts;
  const empty = !isLoading && !posts.length && !news.length && !articles.length;

  return (
    <div className="writing journal">
      <PageSeo {...JOURNAL_PAGE_SEO} />
      <header className="writing-head">
        <h1 className="writing-title">
          <FlowText as="span" text="Journal">
            Journal
          </FlowText>
        </h1>
      </header>
      {isLoading ? <p className="writing-empty lab-mono">Loading</p> : null}
      {empty ? <p className="writing-empty">Nothing yet.</p> : null}
      {PARTS.map((part) => (
        <JournalPart key={part.id} {...part} />
      ))}
    </div>
  );
}
