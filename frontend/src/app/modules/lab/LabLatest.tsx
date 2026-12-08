import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type WheelEvent,
} from 'react';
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
  const [dragPos, setDragPos] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const userPickedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const wheelPosRef = useRef<number | null>(null);
  const wheelTimerRef = useRef<number | null>(null);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPos: number;
    currentPos: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    axis: 'x' | 'y' | null;
    captured: boolean;
  } | null>(null);

  const firstTopicId = buckets[0]?.id;
  const activeBucket = buckets.find((b) => b.id === topic) ?? buckets[0];

  useEffect(() => {
    if (!firstTopicId) return;
    // Before the visitor picks a tab, default to the lead bucket (Releases) as soon as project posts finish loading.
    if ((!userPickedRef.current && topic !== firstTopicId) || !buckets.some((b) => b.id === topic)) {
      setTopic(firstTopicId);
      setActiveIndex(0);
      setDragPos(null);
    }
  }, [buckets, firstTopicId, topic]);

  useEffect(
    () => () => {
      if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current);
    },
    [],
  );

  if (!activeBucket) return null;

  const items = activeBucket.items;
  const maxIndex = Math.max(0, items.length - 1);
  const safeIndex = Math.min(activeIndex, maxIndex);
  const displayPos = dragPos ?? safeIndex;
  const highlightedIndex = Math.max(0, Math.min(maxIndex, Math.round(displayPos)));
  const current = items[highlightedIndex];
  const dateLabel = current ? formatItemDate(current.at) : '';

  const clampPos = (value: number) => Math.max(0, Math.min(maxIndex, value));
  const stepPx = () => (typeof window !== 'undefined' && window.innerWidth <= 600 ? 155 : 220);

  const step = (delta: number) => {
    if (items.length <= 1) return;
    setDragPos(null);
    setActiveIndex((cur) => (cur + delta + items.length) % items.length);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (wheelTimerRef.current !== null) {
      window.clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = null;
    }
    wheelPosRef.current = null;
    const basePos = dragPos ?? safeIndex;
    const now = performance.now();
    gestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPos: basePos,
      currentPos: basePos,
      lastX: event.clientX,
      lastTime: now,
      velocity: 0,
      axis: null,
      captured: false,
    };
    suppressClickRef.current = false;
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== event.pointerId) return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;

    if (!g.axis) {
      if (Math.hypot(dx, dy) < 5) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.35) {
        g.axis = 'y';
        gestureRef.current = null;
        return;
      }
      g.axis = 'x';
      suppressClickRef.current = true;
      setIsDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
        g.captured = true;
      } catch {
        // Ignore if capture is unsupported on this pointer.
      }
    }

    const pxPerCard = stepPx();
    const raw = g.startPos - dx / pxPerCard;
    const clamped = clampPos(raw);
    const over = raw - clamped;
    const nextPos = clamped + over * 0.28;

    const now = performance.now();
    const dt = Math.max(1, now - g.lastTime);
    const instV = (event.clientX - g.lastX) / dt;
    g.velocity = g.velocity * 0.55 + instV * 0.45;
    g.lastX = event.clientX;
    g.lastTime = now;
    g.currentPos = nextPos;
    setDragPos(nextPos);
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== event.pointerId) return;
    gestureRef.current = null;
    if (g.captured) {
      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore cleanup errors.
      }
    }
    if (g.axis === 'x') {
      const pxPerCard = stepPx();
      const projected = g.currentPos - (g.velocity * 170) / pxPerCard;
      setActiveIndex(Math.round(clampPos(projected)));
      requestAnimationFrame(() => {
        suppressClickRef.current = false;
      });
    }
    setDragPos(null);
    setIsDragging(false);
  };

  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (items.length <= 1) return;
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 2) return;
    event.preventDefault();
    const pxPerCard = stepPx();
    const base = wheelPosRef.current ?? dragPos ?? safeIndex;
    const raw = base + event.deltaX / pxPerCard;
    const clamped = clampPos(raw);
    const nextPos = clamped + (raw - clamped) * 0.28;
    wheelPosRef.current = nextPos;
    setIsDragging(true);
    setDragPos(nextPos);

    if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current);
    wheelTimerRef.current = window.setTimeout(() => {
      const settled = Math.round(clampPos(wheelPosRef.current ?? safeIndex));
      wheelPosRef.current = null;
      wheelTimerRef.current = null;
      setActiveIndex(settled);
      setDragPos(null);
      setIsDragging(false);
    }, 130);
  };

  const preventNativeDrag = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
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
                setDragPos(null);
              }}
            >
              {b.label} ({b.total})
            </button>
          );
        })}
      </div>

      <div
        className={`latest-deck${isDragging ? ' is-dragging' : ''}`}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={`${activeBucket.label} deck`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={onWheel}
        onDragStart={preventNativeDrag}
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
            const offset = idx - displayPos;
            const abs = Math.abs(offset);
            const isCenter = idx === highlightedIndex;
            const isSettledCenter = !isDragging && idx === safeIndex;
            const visible = abs <= 3.2;
            const rotY = Math.max(-34, Math.min(34, -offset * 26));
            const scale = Math.max(0.74, 1 - Math.min(abs, 3) * 0.11);
            const tz = -Math.min(abs, 3) * 32;
            const transform = reduceMotion
              ? `translate(-50%, -50%) translateX(calc(${offset} * var(--deck-step))) scale(${isCenter ? 1 : 0.9})`
              : `translate(-50%, -50%) translateX(calc(${offset} * var(--deck-step))) translateZ(${tz}px) rotateY(${rotY}deg) scale(${scale})`;
            const opacity = visible ? Math.max(0, 1 - abs * 0.31) : 0;

            const onCardClick = (event: MouseEvent<HTMLElement>) => {
              if (suppressClickRef.current) {
                event.preventDefault();
                suppressClickRef.current = false;
                return;
              }
              if (!isSettledCenter) {
                event.preventDefault();
                setDragPos(null);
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
                  zIndex: Math.round(20 - abs * 3),
                  pointerEvents: visible ? 'auto' : 'none',
                }}
                aria-hidden={!isCenter}
              >
                {!isSettledCenter ? (
                  <button
                    type="button"
                    draggable={false}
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
                  <a
                    className={cardClass}
                    draggable={false}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onCardClick}
                  >
                    {content}
                  </a>
                ) : (
                  <Link className={cardClass} draggable={false} to={item.href} onClick={onCardClick}>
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
            {String(highlightedIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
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
