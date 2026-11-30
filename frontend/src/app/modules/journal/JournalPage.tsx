import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageSeo } from '@/seo/PageSeo';
import { JOURNAL_PAGE_SEO } from '@/seo/pageSeoConfig';
import { FlowText } from '@/modules/lab/FlowText';
import { useProjectPosts } from '@/lib/projectPosts';
import { sectionOf, type PostSection } from '@/lib/latestFeed';
import { JournalRow } from './JournalRow';
import '@/modules/lab/lab.css';
import '@/modules/blog/public/list/writing.css';
import './journal.css';

const JOURNAL_TABS: { id: PostSection; label: string }[] = [
  { id: 'events', label: 'Events' },
  { id: 'news', label: 'News' },
  { id: 'articles', label: 'Articles' },
];

const isTab = (value: string | null): value is PostSection => JOURNAL_TABS.some((tab) => tab.id === value);

/**
 * /journal (TASK-DB-0170): the open side of the studio, from the owner's command center across every project, in
 * three tabs: Events (with each event's label), News and Articles. The tab lives in the address (?tab=news), so a
 * link or the back button opens the same one. Separate from Writing, which is the owner's personal blog.
 */
export function JournalPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { posts, isLoading } = useProjectPosts();
  const byTab = (id: PostSection) => posts.filter((post) => sectionOf(post.kind) === id);
  const asked = searchParams.get('tab');
  // With no tab asked for, open the first one that has posts.
  const tab: PostSection = isTab(asked) ? asked : (JOURNAL_TABS.find((t) => byTab(t.id).length)?.id ?? 'events');
  const shown = byTab(tab);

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

      <div className="writing-tools">
        <nav className="writing-topics journal-tabs" aria-label="Journal">
          {JOURNAL_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="writing-topic"
              aria-pressed={tab === t.id}
              onClick={() => navigate(`/journal?tab=${t.id}`, { replace: true })}
            >
              {t.label}
              <span className="journal-count lab-mono">{byTab(t.id).length}</span>
            </button>
          ))}
        </nav>
      </div>

      {isLoading ? (
        <p className="writing-empty lab-mono">Loading</p>
      ) : shown.length === 0 ? (
        <p className="writing-empty">Nothing yet.</p>
      ) : (
        <ol className="writing-list">
          {shown.map((post, index) => (
            <li key={`${post.project}-${post.id}`}>
              <JournalRow post={post} index={index} showLabel={tab === 'events'} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
