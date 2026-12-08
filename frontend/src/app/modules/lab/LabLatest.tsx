import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'motion/react';
import { useBlogCategories, useBlogData } from '@/modules/blog/data/blogData';
import { resolveBlogCategoryId } from '@/modules/blog/lib/blogCategoryNav';
import { usePortfolio } from '@/portfolios/PortfolioContext';
import { firstJournalPhoto } from '../../lib/journalBody';
import { useProjectPosts } from '../../lib/projectPosts';
import { blogToFeedItem, projectPostToFeedItem, sectionOf, type FeedItem } from '../../lib/latestFeed';
import './latest.css';

type DeckTopicId = 'releases' | 'writing' | 'events' | 'news';

const DECK_LIMIT = 8;

const WRITING_COVERS = [
  '/lab/writing/writing-01.jpg',
  '/lab/writing/writing-02.jpg',
  '/lab/writing/writing-03.jpg',
  '/lab/writing/writing-04.jpg',
  '/lab/writing/writing-05.jpg',
  '/lab/writing/writing-06.jpg',
  '/lab/writing/writing-07.jpg',
  '/lab/writing/writing-08.jpg',
] as const;

const formatItemDate = (at: number): string => {
  if (!at) return '';
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
};

function DeckCardMedia({ item }: { item: FeedItem }) {
  return (
    <figure className="latest-media">
      {item.imageUrl ? (
        <img src={item.imageUrl} alt="" loading="lazy" decoding="async" draggable={false} />
      ) : (
        <span className="latest-poster" aria-hidden="true">
          {item.tag}
        </span>
      )}
      <span className="latest-tag lab-mono">{item.tag}</span>
    </figure>
  );
}

function DeckCardBody({ item, index }: { item: FeedItem; index: number }) {
  return (
    <>
      <DeckCardMedia item={item} />
      <div className="latest-content">
        <div className="latest-meta">
          <p className="latest-type lab-mono">{item.type}</p>
          <span className="latest-num lab-mono">{String(index + 1).padStart(2, '0')}</span>
        </div>
        <h3 className="latest-title">{item.title}</h3>
      </div>
    </>
  );
}

/**
 * Homepage Latest catalogue (Obvious.com-inspired 3D perspective draggable card deck + topic switcher):
 * keeps Portfolio, Writing, and Journal distinct while showcasing Releases, Writing, Events, and News.
 */
export function LabLatest() {
  const reduceMotion = useReducedMotion();
  const { blogs } = useBlogData();
  const categories = useBlogCategories();
  const { posts } = useProjectPosts();
  const { pathTo } = usePortfolio();

  const buckets = useMemo(() => {
    const label = (category: string | undefined) => {
      const id = resolveBlogCategoryId(category ?? '', categories);
      return categories.find((c) => c.id === id)?.label ?? 'Writing';
    };
    const byNewest = (a: FeedItem, b: FeedItem) => b.at - a.at;

    const writingAll = blogs
      .map((blog) => blogToFeedItem(blog, label, (id) => pathTo(`/blogs/${id}`)))
      .sort(byNewest)
      .map((item, index) => ({
        ...item,
        imageUrl: WRITING_COVERS[index % WRITING_COVERS.length],
      }));

    const journalItems = (target: 'releases' | 'events' | 'news') =>
      posts
        .filter((post) => sectionOf(post.kind) === target)
        .map((post) => {
          const item = projectPostToFeedItem(post);
          return {
            ...item,
            imageUrl: item.imageUrl || firstJournalPhoto(post.body)?.url || null,
          };
        })
        .sort(byNewest);

    const releasesAll = journalItems('releases');
    const eventsAll = journalItems('events');
    const newsAll = journalItems('news');

    return [
      { id: 'releases' as DeckTopicId, label: 'Releases', total: releasesAll.length, items: releasesAll.slice(0, DECK_LIMIT) },
      { id: 'writing' as DeckTopicId, label: 'Writing', total: writingAll.length, items: writingAll.slice(0, DECK_LIMIT) },
      { id: 'events' as DeckTopicId, label: 'Events', total: eventsAll.length, items: eventsAll.slice(0, DECK_LIMIT) },
      { id: 'news' as DeckTopicId, label: 'News', total: newsAll.length, items: newsAll.slice(0, DECK_LIMIT) },
    ].filter((b) => b.items.length > 0);
  }, [blogs, categories, posts, pathTo]);

  const [topic, setTopic] = useState<DeckTopicId>('releases');
  const [activeIndex, setActiveIndex] = useState(0);
  const userPickedRef = useRef(false);
  const dragStartX = useRef<number | null>(null);
  const dragged = useRef(false);

  const firstTopicId = buckets[0]?.id;
  const activeBucket = buckets.find((b) => b.id === topic) ?? buckets[0];

  useEffect(() => {
    if (!firstTopicId) return;
    // Before the visitor picks a tab, default to the lead bucket (Releases) as soon as project posts finish loading.
    if ((!userPickedRef.current && topic !== firstTopicId) || !buckets.some((b) => b.id === topic)) {
      setTopic(firstTopicId);
      setActiveIndex(0);
    }
  }, [buckets, firstTopicId, topic]);

  if (!activeBucket) return null;

  const items = activeBucket.items;
  const safeIndex = Math.min(activeIndex, items.length - 1);
  const current = items[safeIndex];
  const dateLabel = current ? formatItemDate(current.at) : '';

  const step = (delta: number) => {
    if (items.length <= 1) return;
    setActiveIndex((cur) => (cur + delta + items.length) % items.length);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragStartX.current = event.clientX;
    dragged.current = false;
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    if (Math.abs(event.clientX - dragStartX.current) > 12) dragged.current = true;
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const dx = event.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(dx) > 36) step(dx < 0 ? 1 : -1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    }
  };

  return (
    <section className="latest" id="latest" aria-labelledby="latest-title">
      <header className="latest-head">
        <div>
          <p className="story-kicker lab-mono">Latest</p>
          <h2 id="latest-title" className="story-headline">
            Notes from the studio and the projects.
          </h2>
        </div>
        <nav className="latest-links lab-mono" aria-label="Latest">
          <Link to={pathTo('/blogs')}>Writing</Link>
          <Link to={pathTo('/journal')} className="latest-explore">
            Journal
          </Link>
        </nav>
      </header>

      <div className="latest-topics" role="tablist" aria-label="Latest topics">
        {buckets.map((b) => {
          const selected = b.id === activeBucket.id;
          return (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className="latest-topic-tab lab-mono"
              onClick={() => {
                userPickedRef.current = true;
                setTopic(b.id);
                setActiveIndex(0);
              }}
            >
              {b.label} ({b.total})
            </button>
          );
        })}
      </div>

      <div
        className="latest-deck"
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={`${activeBucket.label} deck`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          dragStartX.current = null;
        }}
        onKeyDown={onKeyDown}
      >
        <div className="latest-ticks latest-ticks-left" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="latest-ticks latest-ticks-right" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>

        <ol className="latest-deck-stage" role="list">
          {items.map((item, idx) => {
            const offset = idx - safeIndex;
            const abs = Math.abs(offset);
            const isCenter = offset === 0;
            const visible = abs <= 2;
            const transform = reduceMotion
              ? `translate(-50%, -50%) translateX(calc(${offset} * var(--deck-step))) scale(${isCenter ? 1 : 0.9})`
              : `translate(-50%, -50%) translateX(calc(${offset} * var(--deck-step))) translateZ(${isCenter ? 0 : -36}px) rotateY(${isCenter ? 0 : offset > 0 ? -28 : 28}deg) scale(${isCenter ? 1 : 0.86})`;
            const opacity = visible ? (isCenter ? 1 : abs === 1 ? 0.72 : 0.32) : 0;

            const onCardClick = (event: MouseEvent<HTMLElement>) => {
              if (dragged.current) {
                event.preventDefault();
                dragged.current = false;
                return;
              }
              if (!isCenter) {
                event.preventDefault();
                setActiveIndex(idx);
              }
            };

            const cardClass = `latest-card ${isCenter ? 'is-center' : ''}`;
            const content = <DeckCardBody item={item} index={idx} />;

            return (
              <li
                key={item.key}
                className="latest-deck-item"
                style={{
                  transform,
                  opacity,
                  zIndex: 10 - abs,
                  pointerEvents: visible ? 'auto' : 'none',
                }}
                aria-hidden={!isCenter}
              >
                {!isCenter ? (
                  <button
                    type="button"
                    className={`${cardClass} latest-card-side`}
                    onClick={onCardClick}
                    aria-label={`Center card: ${item.title}`}
                  >
                    {content}
                  </button>
                ) : !item.href ? (
                  <div className={cardClass} onClick={onCardClick}>
                    {content}
                  </div>
                ) : item.external ? (
                  <a className={cardClass} href={item.href} target="_blank" rel="noopener noreferrer" onClick={onCardClick}>
                    {content}
                  </a>
                ) : (
                  <Link className={cardClass} to={item.href} onClick={onCardClick}>
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="latest-pager">
        <button
          type="button"
          className="latest-pager-btn lab-mono"
          onClick={() => step(-1)}
          disabled={items.length <= 1}
        >
          ← Prev
        </button>
        <p className="latest-pager-status lab-mono">
          <span className="latest-pager-count">
            {String(safeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
          {dateLabel ? <span> · {dateLabel}</span> : null}
        </p>
        <button
          type="button"
          className="latest-pager-btn lab-mono"
          onClick={() => step(1)}
          disabled={items.length <= 1}
        >
          Next →
        </button>
      </div>
    </section>
  );
}
