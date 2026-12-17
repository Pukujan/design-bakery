import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageSeo } from '@/seo/PageSeo';
import { JOURNAL_PAGE_SEO } from '@/seo/pageSeoConfig';
import { useProjectPosts } from '@/lib/projectPosts';
import { projectPostHref, sectionOf, type PostSection, type ProjectPost } from '@/lib/latestFeed';
import { firstJournalPhoto } from '@/lib/journalBody';
import { PostLink } from './JournalRow';
import { Reveal } from './story/StoryParts';
import '@/modules/lab/lab.css';
import './journal.css';

const JOURNAL_TABS: { id: PostSection; label: string }[] = [
  { id: 'events', label: 'Events' },
  { id: 'news', label: 'News' },
  { id: 'releases', label: 'Releases' },
];

const parseTab = (value: string | null): PostSection | null => {
  if (value === 'articles') return 'releases';
  return JOURNAL_TABS.find((tab) => tab.id === value)?.id ?? null;
};

const JOURNAL_COVER = '/lab/journal-cover.webp';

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
  const image = post.imageUrl || firstJournalPhoto(post.body)?.url || JOURNAL_COVER;
  const title = post.title.replace(/\*([^*]+)\*/g, '$1');
  const inner = (
    <>
      <span className="journal-card-photo">
        <img
          src={image}
          alt=""
          loading={index < 2 ? 'eager' : 'lazy'}
          decoding="async"
          onError={(event) => { if (event.currentTarget.getAttribute('src') !== JOURNAL_COVER) event.currentTarget.src = JOURNAL_COVER; }}
        />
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

/** A chronological gallery of the studio's published events, news, and articles. */
export function JournalPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { posts, isLoading } = useProjectPosts();
  const byTab = (id: PostSection) => posts.filter((post) => sectionOf(post.kind) === id);
  const asked = parseTab(searchParams.get('tab'));
  const topicSlug = searchParams.get('topic')?.trim() || '';
  const topicLabel = topicSlug
    ? posts.flatMap((post) => post.topics).find((topic) => topic.slug === topicSlug)?.label ?? topicSlug
    : '';
  // With no tab asked for, open the first one that has posts.
  const tab: PostSection = asked ?? JOURNAL_TABS.find((t) => byTab(t.id).length)?.id ?? 'events';
  const shown = topicSlug
    ? posts.filter((post) => post.topics.some((topic) => topic.slug === topicSlug))
    : byTab(tab);

  return (
    <div className="journal">
      <PageSeo {...JOURNAL_PAGE_SEO} />
      <header className="journal-head">
        <h1 className="journal-title">
          Jour<em>nal</em>
        </h1>
        {topicSlug ? (
          <div className="journal-topic-bar" aria-label="Filtered by topic">
            <span>
              Topic: <strong>{topicLabel}</strong>
            </span>
            <Link to="/journal" className="journal-topic-clear">
              Show all
            </Link>
          </div>
        ) : (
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
        )}
      </header>

      {isLoading ? (
        <p className="journal-empty">Loading</p>
      ) : shown.length === 0 ? (
        <p className="journal-empty">Nothing yet.</p>
      ) : (
        <section className="journal-grid" aria-label={topicSlug ? topicLabel : JOURNAL_TABS.find((t) => t.id === tab)?.label}>
          {shown.map((post, index) => (
            <JournalCard key={`${post.project}-${post.id}`} post={post} index={index} />
          ))}
        </section>
      )}
    </div>
  );
}
