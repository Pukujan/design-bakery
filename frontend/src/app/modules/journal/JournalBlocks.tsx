import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { Article } from '@/modules/lab/Article';
import { linkEntitiesInMarkdown, parseJournalBody, placeJournalPhotos, type BodyBlock, type EntityTarget, type Photo } from '@/lib/journalBody';
import { anchorAllocator, plainHeading } from '@/lib/headingAnchors';
import { Accent, Figure } from './story/StoryParts';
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
      <figcaption>
        {block.name}
        {block.role ? `, ${block.role}` : ''}
      </figcaption>
    </figure>
  );
}

function Gallery({ block }: { block: Extract<BodyBlock, { type: 'gallery' }> }) {
  return (
    <div className="journal-gallery">
      {block.photos.map((photo, index) => (
        <figure key={`${photo.url}-${index}`}>
          <a className="journal-photo" href={photo.url} target="_blank" rel="noopener noreferrer" aria-label={photo.caption ? `Open image: ${photo.caption}` : 'Open full-size image'}>
            <img src={photo.url} alt={photo.caption} loading="lazy" decoding="async" />
          </a>
          {photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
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
          <dt>{stat.label}</dt>
          <dd>
            <Figure value={stat.value} />
          </dd>
        </div>
      ))}
    </dl>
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

const WIDE = new Set<BodyBlock['type']>(['stats']);

/**
 * A Journal post's body in the story page's blocks (TASK-DB-0170): markdown in the article type (its `##` headings as
 * section heads, its lists as numbered rows on an event), pull quotes with who said them, photos and galleries with
 * caption, and the big-number stats band. Each block rises in as it scrolls into view. On an
 * event page, stats and photos run wider than the text column.
 */
export function JournalStory({
  body,
  layout,
  cover,
  videoUrl,
  entities,
}: {
  body: string;
  layout: StoryLayout;
  cover?: Photo;
  videoUrl?: string | null;
  entities?: readonly EntityTarget[];
}) {
  const blocks = useMemo(() => {
    const raw = placeJournalPhotos(parseJournalBody(body), videoUrl ? undefined : cover);
    if (!entities?.length) return raw;
    const used = new Set<string>();
    return raw.map((block) =>
      block.type === 'markdown' ? { ...block, text: linkEntitiesInMarkdown(block.text, entities, used) } : block,
    );
  }, [body, cover, entities, videoUrl]);
  const videoWrap = layout === 'event' ? 'story-col' : undefined;
  return (
    <div className={`journal-story journal-story-${layout}`}>
      {videoUrl ? (
        <div className={videoWrap}>
          <figure className="journal-video journal-video-native">
            <video src={videoUrl} poster={cover?.url} controls playsInline preload="metadata" />
            {cover?.caption ? <figcaption>{cover.caption}</figcaption> : null}
          </figure>
        </div>
      ) : null}
      {blocks.map((block, i) => {
        const width = layout === 'event' ? (WIDE.has(block.type) ? 'story-wide' : 'story-col') : undefined;
        let inner: ReactNode;
        if (block.type === 'quote') inner = <Quote block={block} layout={layout} />;
        else if (block.type === 'gallery') inner = <Gallery block={block} />;
        else if (block.type === 'stats') inner = <Stats block={block} />;
        else if (block.type === 'linkedin-video')
          inner = (
            <figure className="journal-video">
              <figcaption>
                <a href={`https://www.linkedin.com/feed/update/urn:li:activity:${block.activity}/`} target="_blank" rel="noopener noreferrer">{block.label} on LinkedIn</a>
              </figcaption>
              <iframe
                src={`https://www.linkedin.com/embed/feed/update/urn:li:activity:${block.activity}`}
                title={block.label}
                loading="lazy"
                allowFullScreen
              />
            </figure>
          );
        else if (block.type === 'youtube-video')
          inner = (
            <figure className="journal-video journal-video-youtube">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${block.videoId}`}
                title={block.label}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
              <figcaption>
                <a href={`https://www.youtube.com/watch?v=${block.videoId}`} target="_blank" rel="noopener noreferrer">
                  {block.label} on YouTube
                </a>
              </figcaption>
            </figure>
          );
        else
          inner = (
            <div className="post-body journal-markdown">
              <Article source={block.text} flow={false} />
            </div>
          );
        return (
          <div key={i} className={width}>
            {inner}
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
          {talk.speaker ? <span className="journal-talk-speaker">{talk.speaker}</span> : null}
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
      <h2 id="post-sources-title" className="journal-sources-title">
        Sources
      </h2>
      <ol>
        {sources.map((link) => (
          <li key={link.url}>
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>
            <span className="journal-source-host">{hostOf(link.url)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function renderMentionLink(mention: ProjectPost['mentions'][number]) {
  if (!mention.url) return mention.name;
  if (mention.url.startsWith('/')) return <Link to={mention.url}>{mention.name}</Link>;
  return (
    <a href={mention.url} target="_blank" rel="noopener noreferrer">
      {mention.name}
    </a>
  );
}

function formatRelatedDate(date: string): string {
  const at = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return '';
  return at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** Tagged people and partner organizations for this story, matching Octo's entity display. */
export function JournalMentions({ mentions }: { mentions: ProjectPost['mentions'] }) {
  if (!mentions.length) return null;
  const people = mentions.filter((m) => m.kind === 'person');
  const partners = mentions.filter((m) => m.kind !== 'person');
  const heading = people.length && partners.length ? 'People & Partners' : people.length ? 'People' : 'Partners';
  return (
    <section className="post-sources journal-meta-section" aria-labelledby="post-people-title">
      <h2 id="post-people-title" className="journal-sources-title">
        {heading}
      </h2>
      {people.length ? (
        <p className="journal-meta-line">
          <span className="journal-meta-label">With </span>
          {people.map((m, i) => (
            <span key={m.slug || m.name}>
              {i > 0 ? ', ' : null}
              {renderMentionLink(m)}
            </span>
          ))}
        </p>
      ) : null}
      {partners.length ? (
        <p className="journal-meta-line">
          {people.length ? <span className="journal-meta-label">Partners </span> : null}
          {partners.map((m, i) => (
            <span key={m.slug || m.name}>
              {i > 0 ? ', ' : null}
              {renderMentionLink(m)}
            </span>
          ))}
        </p>
      ) : null}
    </section>
  );
}

/** Clickable editorial topics linking to filtered views of the Journal. */
export function JournalTopics({ topics }: { topics: ProjectPost['topics'] }) {
  if (!topics.length) return null;
  return (
    <section className="post-sources journal-meta-section" aria-labelledby="post-topics-title">
      <h2 id="post-topics-title" className="journal-sources-title">
        Topics
      </h2>
      <p className="journal-meta-line">
        {topics.map((t, i) => (
          <span key={t.slug}>
            {i > 0 ? ' · ' : null}
            <Link to={`/journal?topic=${encodeURIComponent(t.slug)}`}>{t.label}</Link>
          </span>
        ))}
      </p>
    </section>
  );
}

/** Related Journal stories connected via shared entities or citations. */
export function JournalRelated({ backlinks, project }: { backlinks: ProjectPost['backlinks']; project: string }) {
  if (!backlinks.length) return null;
  return (
    <section className="post-sources journal-meta-section" aria-labelledby="post-related-title">
      <h2 id="post-related-title" className="journal-sources-title">
        Related in the Journal
      </h2>
      <ol>
        {backlinks.map((b) => (
          <li key={b.slug}>
            <Link to={`/journal/${project}/${b.slug}`}>{b.title.replace(/\*([^*]+)\*/g, '$1')}</Link>
            {b.date ? <span className="journal-source-host">{formatRelatedDate(b.date)}</span> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
