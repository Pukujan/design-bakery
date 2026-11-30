import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageSeo } from '@/seo/PageSeo';
import { JOURNAL_PAGE_SEO } from '@/seo/pageSeoConfig';
import { FlowText } from '@/modules/lab/FlowText';
import { useProjectPosts } from '@/lib/projectPosts';
import { groupByMonth, sectionOf, type PostSection } from '@/lib/latestFeed';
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
 * three tabs: Events, News and Articles. Each list is plain month headings over rows of a date and a title, nothing in
 * mono and no labels (owner, 2026-11-30). The tab lives in the address (?tab=news), so a link or the back button opens
 * the same one. Separate from Writing, which is the owner's personal blog.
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
            </button>
          ))}
        </nav>
      </div>

      {isLoading ? (
        <p className="writing-empty">Loading</p>
      ) : shown.length === 0 ? (
        <p className="writing-empty">Nothing yet.</p>
      ) : (
        <div className="journal-month-list">
          {groupByMonth(shown).map((group) => (
            <section key={group.key} className="journal-month" aria-labelledby={`journal-month-${group.key}`}>
              <h2 id={`journal-month-${group.key}`} className="journal-month-heading">
                {group.heading}
              </h2>
              <ol className="journal-rows">
                {group.posts.map((post) => (
                  <li key={`${post.project}-${post.id}`}>
                    <JournalRow post={post} />
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
