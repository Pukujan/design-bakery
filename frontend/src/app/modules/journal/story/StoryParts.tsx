import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { creditLine, entityTargetsOf, photoCreditsOf, splitAccent, splitEntityRuns, splitFigure, type Photo } from '@/lib/journalBody';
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

/** A summary identical to the opening paragraph would repeat immediately below the headline. */
export function StoryIntro({ post }: { post: ProjectPost }) {
  const normalized = (text: string) => plainText(text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')).replace(/\s+/g, ' ').trim();
  const opening = post.body.trim().split(/\n\s*\n/, 1)[0] ?? '';
  if (!post.summary || normalized(post.summary) === normalized(opening)) return null;
  const runs = splitEntityRuns(post.summary, entityTargetsOf(post));
  return (
    <p className="story-claim">
      {runs.map((run, index) =>
        !run.href ? (
          run.text
        ) : run.href.startsWith('/') ? (
          <Link key={index} to={run.href}>
            {run.text}
          </Link>
        ) : (
          <a key={index} href={run.href} target="_blank" rel="noopener noreferrer">
            {run.text}
          </a>
        ),
      )}
    </p>
  );
}

export function storyCover(post: ProjectPost): Photo | undefined {
  if (!post.imageUrl) return undefined;
  const caption = post.imageCaption.replace(/(?:^|\s·\s)Photo(?: by|:).*$/i, '').trim();
  return { url: post.imageUrl, caption, credit: creditOf(post.imageCaption) };
}

/** The Journal post before (older) and after (newer) this one: an arrow and the title, nothing else. */
export function PrevNext({ post, posts }: { post: ProjectPost; posts: ProjectPost[] }) {
  const journal = posts.filter((p) => sectionOf(p.kind));
  const at = journal.findIndex((p) => p.project === post.project && p.id === post.id);
  if (at < 0) return null;
  const pair: ['prev' | 'next', ProjectPost | undefined][] = [
    ['prev', journal[at + 1]],
    ['next', journal[at - 1]],
  ];
  if (!pair.some(([, p]) => p && projectPostHref(p))) return null;
  return (
    <nav className="story-next" aria-label="More from the Journal">
      {pair.map(([label, p]) => {
        const href = p ? projectPostHref(p) : null;
        if (!p || !href) return <span key={label} />;
        return (
          <PostLink key={label} href={href} className="story-next-link">
            {label === 'prev' ? (
              <ArrowLeft className="story-next-arrow" size={28} strokeWidth={1.6} aria-label="Previous" />
            ) : (
              <ArrowRight className="story-next-arrow" size={28} strokeWidth={1.6} aria-label="Next" />
            )}
            <span className="story-next-title">
              <Accent text={p.title} />
            </span>
          </PostLink>
        );
      })}
    </nav>
  );
}

/** One plain line at the end of a story for the photographers (never a stamp on the pictures). */
export function CreditLine({ heroCaption, body }: { heroCaption: string; body: string }) {
  const line = creditLine(creditOf(heroCaption), photoCreditsOf(body));
  return line ? <p className="story-credit-line">{line}</p> : null;
}

/** The close of every story: the studio's call to action. */
export function StoryCta() {
  return (
    <section className="story-cta">
      <Link to="/contact" className="story-cta-title">
        Got a hard one? <em className="story-serif">Let&apos;s build it.</em>
      </Link>
    </section>
  );
}
