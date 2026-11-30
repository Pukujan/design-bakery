import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageSeo } from '@/seo/PageSeo';
import { JOURNAL_PAGE_SEO } from '@/seo/pageSeoConfig';
import { useProjectPosts } from '@/lib/projectPosts';
import { projectPostHref, sectionOf, type PostSection, type ProjectPost } from '@/lib/latestFeed';
import { JournalRow, PostLink } from './JournalRow';
import { Reveal } from './story/StoryParts';
import '@/modules/lab/lab.css';
import './journal.css';

const JOURNAL_TABS: { id: PostSection; label: string }[] = [
  { id: 'events', label: 'Events' },
  { id: 'news', label: 'News' },
  { id: 'articles', label: 'Articles' },
];

const isTab = (value: string | null): value is PostSection => JOURNAL_TABS.some((tab) => tab.id === value);

const MORE: Record<PostSection, string> = { events: 'More events', news: 'More news', articles: 'More articles' };

/** The Work section's rhythm (the owner's board mock): a wide 4:3, a tall 3:4, a square, a low offset 16:10, repeating. */
const TILES = ['journal-tile-a', 'journal-tile-b', 'journal-tile-c', 'journal-tile-d'];

/** "Nov 30, 2026" under a picture. */
function cardDate(post: ProjectPost): string {
  if (!post.date) return '';
  const at = new Date(`${post.date}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return '';
  if (post.datePrecision === 'year') return String(at.getUTCFullYear());
  if (post.datePrecision === 'month') return at.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function JournalCard({ post, index }: { post: ProjectPost; index: number }) {
  const href = projectPostHref(post);
  const title = post.title.replace(/\*([^*]+)\*/g, '$1');
  const inner = (
    <>
      <span className="journal-card-photo">
        <img src={post.imageUrl ?? ''} alt="" loading={index < 2 ? 'eager' : 'lazy'} decoding="async" />
      </span>
      <span className="journal-card-title">{title}</span>
      <span className="journal-card-date">{cardDate(post)}</span>
    </>
  );
  return (
    <Reveal className={`journal-tile ${TILES[index % TILES.length]}`}>
      {href ? (
        <PostLink href={href} className="journal-card">
          {inner}
        </PostLink>
      ) : (
        <div className="journal-card">{inner}</div>
      )}
    </Reveal>
  );
}

/**
 * /journal (TASK-DB-0170, image grid TASK-DB-0173): the open side of the studio, from the owner's command center across
 * every project, in three tabs: Events, News and Articles. Posts with a picture fill a staggered grid like the home
 * page's Work section (big pictures, a condensed caps title and a plain date); the rest follow as plain rows of a date
 * and a title under "More events". Nothing in mono, no labels (owner, 2026-11-30). The tab lives in the address
 * (?tab=news), so a link or the back button opens the same one. Separate from Writing, the owner's personal blog.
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
  const pictured = shown.filter((post) => post.imageUrl);
  const plain = shown.filter((post) => !post.imageUrl);

  return (
    <div className="journal">
      <PageSeo {...JOURNAL_PAGE_SEO} />
      <header className="journal-head">
        <h1 className="journal-title">
          Jour<em>nal</em>
        </h1>
        <nav className="journal-tabs" aria-label="Journal">
          {JOURNAL_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="journal-tab"
              aria-pressed={tab === t.id}
              onClick={() => navigate(`/journal?tab=${t.id}`, { replace: true })}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {isLoading ? (
        <p className="journal-empty">Loading</p>
      ) : shown.length === 0 ? (
        <p className="journal-empty">Nothing yet.</p>
      ) : (
        <>
          {pictured.length ? (
            <section className="journal-grid" aria-label={JOURNAL_TABS.find((t) => t.id === tab)?.label}>
              {pictured.map((post, index) => (
                <JournalCard key={`${post.project}-${post.id}`} post={post} index={index} />
              ))}
            </section>
          ) : null}
          {plain.length ? (
            <section className="journal-more" aria-labelledby="journal-more-title">
              {pictured.length ? (
                <h2 id="journal-more-title" className="journal-more-title">
                  {MORE[tab]}
                </h2>
              ) : null}
              <ol className="journal-rows">
                {plain.map((post) => (
                  <li key={`${post.project}-${post.id}`}>
                    <JournalRow post={post} />
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
