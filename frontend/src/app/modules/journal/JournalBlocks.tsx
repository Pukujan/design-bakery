import { useMemo } from 'react';
import { Play } from 'lucide-react';
import { Article } from '@/modules/lab/Article';
import { parseJournalBody, type BodyBlock } from '@/lib/journalBody';
import type { ProjectPost } from '@/lib/latestFeed';
import './journal.css';

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

function Quote({ block }: { block: Extract<BodyBlock, { type: 'quote' }> }) {
  return (
    <figure className="journal-quote">
      <blockquote>{block.text}</blockquote>
      <figcaption className="lab-mono">
        <b>{block.name}</b>
        {block.role ? ` · ${block.role}` : ''}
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
            <img src={photo.url} alt={photo.caption} loading="lazy" decoding="async" />
          </div>
          {photo.caption || photo.credit ? (
            <figcaption className="lab-mono">
              {photo.caption}
              {photo.credit ? <span> · {photo.credit}</span> : null}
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
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * A Journal post's body in the story page's blocks (TASK-DB-0170): markdown in the article type, pull quotes with
 * who said them, photos and galleries with caption and credit, and the big-number stats band.
 */
export function JournalStory({ body }: { body: string }) {
  const blocks = useMemo(() => parseJournalBody(body), [body]);
  return (
    <div className="journal-story">
      {blocks.map((block, i) => {
        if (block.type === 'quote') return <Quote key={i} block={block} />;
        if (block.type === 'gallery') return <Gallery key={i} block={block} />;
        if (block.type === 'stats') return <Stats key={i} block={block} />;
        return (
          <div key={i} className="post-body journal-markdown">
            <Article source={block.text} flow={false} />
          </div>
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
