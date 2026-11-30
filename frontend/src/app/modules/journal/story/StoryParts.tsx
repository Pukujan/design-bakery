import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { splitAccent, splitFigure } from '@/lib/journalBody';
import { projectPostHref, sectionOf, type ProjectPost } from '@/lib/latestFeed';
import { PostLink } from '../JournalRow';

const EASE = [0.2, 0.7, 0.1, 1] as const;

/** Fades a block up once as it scrolls into view; still with reduced motion. */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.9, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** A 2px lime bar across the top that fills as the reader goes down the page. */
export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return <div ref={bar} className="story-progress" aria-hidden="true" />;
}

/** Text with its one `*word*` set in the lime serif. */
export function Accent({ text }: { text: string }) {
  const { before, accent, after } = splitAccent(text);
  return (
    <>
      {before}
      {accent ? <em className="story-serif">{accent}</em> : null}
      {after}
    </>
  );
}

/** A figure such as `6 of 8`, its middle word in the serif. */
export function Figure({ value }: { value: string }) {
  const { before, accent, after } = splitFigure(value);
  return (
    <>
      {before}
      {accent ? <em className="story-serif">{accent}</em> : null}
      {after}
    </>
  );
}

/** Titles and labels without the accent marks, for lists, page titles and alt text. */
export const plainText = (text: string) => text.replace(/\*([^*]+)\*/g, '$1');

/** "Sat, Nov 14, 2026" for a day, "November 2026" for a month, "2026" for a year. */
export function longDate(post: Pick<ProjectPost, 'date' | 'datePrecision'>): string {
  if (!post.date) return '';
  const at = new Date(`${post.date}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return '';
  if (post.datePrecision === 'year') return String(at.getUTCFullYear());
  if (post.datePrecision === 'month') return at.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return at.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** The photo credit out of a caption: "… · Photo: Kristin Scholten, LinkedIn" → "Photo: Kristin Scholten, LinkedIn". */
export function creditOf(caption: string): string {
  const parts = caption.split(' · ');
  return parts.length > 1 ? parts[parts.length - 1] : /photo:/i.test(caption) ? caption : '';
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

/**
 * The people and partners a post names, on hairlines: initials (never a photo), name, and role and organisation when
 * the command center gives them. A name with a public link (a person's LinkedIn) opens it.
 */
export function People({ post, title }: { post: ProjectPost; title: string }) {
  if (!post.mentions.length) return null;
  return (
    <section className="story-people-wrap" aria-label={title}>
      <h2 className="story-sect lab-mono">
        <span>{title}</span>
        <span>({post.mentions.length})</span>
      </h2>
      <div className="story-people">
        {post.mentions.map((m) => {
          const role = m.role || (m.kind === 'partner' ? 'Partner' : '');
          const inner = (
            <>
              <span className="story-av" aria-hidden="true">
                {initials(m.name)}
              </span>
              <span>
                <span className="story-pn">
                  {m.name}
                  {m.url ? <ArrowUpRight className="story-out" size={16} aria-hidden="true" /> : null}
                </span>
                {role || m.org ? (
                  <span className="story-pr">
                    {role ? <span className="story-role">{role}</span> : null}
                    {role && m.org ? ' · ' : ''}
                    {m.org}
                  </span>
                ) : null}
              </span>
            </>
          );
          return m.url ? (
            <a key={m.name} className="story-person" href={m.url} target="_blank" rel="noopener noreferrer">
              {inner}
            </a>
          ) : (
            <div key={m.name} className="story-person">
              {inner}
            </div>
          );
        })}
      </div>
    </section>
  );
}

const KIND_WORD: Record<string, string> = { events: 'Event', news: 'News', articles: 'Article' };

/** The Journal post before (older) and after (newer) this one, as two big links. */
export function PrevNext({ post, posts }: { post: ProjectPost; posts: ProjectPost[] }) {
  const journal = posts.filter((p) => sectionOf(p.kind));
  const at = journal.findIndex((p) => p.project === post.project && p.id === post.id);
  if (at < 0) return null;
  const pair: [string, ProjectPost | undefined][] = [
    ['← Previous', journal[at + 1]],
    ['Next →', journal[at - 1]],
  ];
  if (!pair.some(([, p]) => p && projectPostHref(p))) return null;
  return (
    <nav className="story-next" aria-label="More from the Journal">
      {pair.map(([label, p]) => {
        const href = p ? projectPostHref(p) : null;
        if (!p || !href) return <span key={label} />;
        return (
          <PostLink key={label} href={href} className="story-next-link">
            <span className="lab-mono story-muted">
              {label} · {KIND_WORD[sectionOf(p.kind) ?? ''] ?? p.type}
            </span>
            <span className="story-next-title">
              <Accent text={p.title} />
            </span>
          </PostLink>
        );
      })}
    </nav>
  );
}

/** The close of every story: the studio's call to action. */
export function StoryCta() {
  return (
    <section className="story-cta">
      <p className="lab-mono story-muted">Journal</p>
      <Link to="/contact" className="story-cta-title">
        Got a hard one? <em className="story-serif">Let&apos;s build it.</em>
      </Link>
    </section>
  );
}
