import { useMemo, type ReactNode } from 'react';
import { Play } from 'lucide-react';
import { Article } from '@/modules/lab/Article';
import { parseJournalBody, type BodyBlock } from '@/lib/journalBody';
import { anchorAllocator, plainHeading } from '@/lib/headingAnchors';
import { Accent, Figure, Reveal } from './story/StoryParts';
import type { ProjectPost } from '@/lib/latestFeed';
import './journal.css';

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/** How a story is laid out: an event leads with the room, an article with the argument, news with the facts. */
export type StoryLayout = 'event' | 'article' | 'news';

function Quote({ block, layout }: { block: Extract<BodyBlock, { type: 'quote' }>; layout: StoryLayout }) {
  return (
    <figure className={`journal-quote journal-quote-${layout}`}>
      <blockquote>
        <Accent text={block.text} />
      </blockquote>
      <figcaption className="lab-mono">
        — <b>{block.name}</b>
        {block.role ? `, ${block.role}` : ''}
      </figcaption>
    </figure>
  );
}

function Gallery({ block }: { block: Extract<BodyBlock, { type: 'gallery' }> }) {
  return (
    <div className={`journal-gallery journal-gallery-${Math.min(block.photos.length, 3)}`}>
      {block.photos.map((photo) => (
        <figure key={photo.url}>
          <div className="journal-photo">
            <img src={photo.url} alt={photo.caption || 'Generated image'} loading="lazy" decoding="async" />
          </div>
          {photo.caption || photo.credit ? (
            <figcaption className="lab-mono">
              <span>{photo.caption}</span>
              {photo.credit ? <span>{photo.credit}</span> : null}
            </figcaption>
          ) : null}
        </figure>
      ))}
    </div>
  );
}

function Stats({ block }: { block: Extract<BodyBlock, { type: 'stats' }> }) {
  return (
    <dl className="journal-stats">
      {block.stats.map((stat) => (
        <div key={stat.label}>
          <dt className="lab-mono">{stat.label}</dt>
          <dd>
            <Figure value={stat.value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The winner or "also" card on an event page. */
function Card({ block }: { block: Extract<BodyBlock, { type: 'card' }> }) {
  return (
    <aside className="journal-card">
      <div>
        {block.kicker ? <p className="lab-mono journal-card-kicker">{block.kicker}</p> : null}
        <h3>
          <Accent text={block.title} />
        </h3>
        {block.text ? <p className="journal-card-text">{block.text}</p> : null}
      </div>
      {block.figure ? (
        <div>
          <p className="journal-card-figure">
            <Figure value={block.figure} />
          </p>
          {block.figureLabel ? <p className="lab-mono journal-card-kicker">{block.figureLabel}</p> : null}
        </div>
      ) : null}
    </aside>
  );
}

/** The `##` headings of a body with the anchors the article renderer gives them, for an article's section list. */
export function headingsOf(body: string): { text: string; id: string }[] {
  const next = anchorAllocator();
  return parseJournalBody(body)
    .filter((b): b is Extract<BodyBlock, { type: 'markdown' }> => b.type === 'markdown')
    .flatMap((b) => [...b.text.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim()))
    .map((text) => ({ text: plainHeading(text), id: next(text) }));
}

const WIDE = new Set<BodyBlock['type']>(['stats', 'gallery']);

/**
 * A Journal post's body in the story page's blocks (TASK-DB-0170): markdown in the article type (its `##` headings as
 * section heads, its lists as numbered rows on an event), pull quotes with who said them, photos and galleries with
 * caption and credit, the big-number stats band and the winner card. Each block rises in as it scrolls into view. On an
 * event page, stats and photos run wider than the text column.
 */
export function JournalStory({ body, layout }: { body: string; layout: StoryLayout }) {
  const blocks = useMemo(() => parseJournalBody(body), [body]);
  return (
    <div className={`journal-story journal-story-${layout}`}>
      {blocks.map((block, i) => {
        const width = layout === 'event' ? (WIDE.has(block.type) ? 'story-wide' : 'story-col') : undefined;
        let inner: ReactNode;
        if (block.type === 'quote') inner = <Quote block={block} layout={layout} />;
        else if (block.type === 'gallery') inner = <Gallery block={block} />;
        else if (block.type === 'stats') inner = <Stats block={block} />;
        else if (block.type === 'card') inner = <Card block={block} />;
        else
          inner = (
            <div className="post-body journal-markdown">
              <Article source={block.text} flow={false} />
            </div>
          );
        return (
          <Reveal key={i} className={width}>
            {inner}
          </Reveal>
        );
      })}
    </div>
  );
}

/** Recorded talks (links with `role: "talk"`): a frame, the talk's title and its speaker, opening on YouTube. */
export function JournalTalks({ links }: { links: ProjectPost['links'] }) {
  const talks = links.filter((link) => link.role === 'talk');
  if (!talks.length) return null;
  return (
    <section className="journal-talks" aria-label="Talks">
      {talks.map((talk) => (
        <a key={talk.url} className="journal-talk" href={talk.url} target="_blank" rel="noopener noreferrer">
          <span className="journal-talk-frame">
            {talk.image ? <img src={talk.image} alt="" loading="lazy" decoding="async" /> : null}
            <span className="journal-talk-play" aria-hidden="true">
              <Play size={16} fill="currentColor" />
            </span>
          </span>
          <span className="journal-talk-title">{talk.title || talk.label}</span>
          {talk.speaker ? <span className="lab-mono journal-talk-speaker">{talk.speaker}</span> : null}
        </a>
      ))}
    </section>
  );
}

/** The post's other links, numbered, with the site each one is on. */
export function JournalSources({ links }: { links: ProjectPost['links'] }) {
  const sources = links.filter((link) => link.role !== 'talk');
  if (!sources.length) return null;
  return (
    <section className="post-sources" aria-labelledby="post-sources-title">
      <h2 id="post-sources-title" className="writing-kicker lab-mono">
        Sources
      </h2>
      <ol>
        {sources.map((link) => (
          <li key={link.url}>
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
            <span className="post-source-host lab-mono">{hostOf(link.url)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
