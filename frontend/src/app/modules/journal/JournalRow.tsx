import { Link } from 'react-router-dom';
import { FlowText } from '@/modules/lab/FlowText';
import { isExternalHref, linkMentions, projectPostHref, type ProjectPost } from '@/lib/latestFeed';

/** "November 2026" for a day or month, "2026" for a year; the same shape as the blog's own dates. */
export function projectPostDate(post: Pick<ProjectPost, 'date' | 'datePrecision'>): string {
  if (!post.date) return '';
  const at = new Date(`${post.date}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return '';
  if (post.datePrecision === 'year') return String(at.getUTCFullYear());
  return at.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function matchesProjectPost(post: ProjectPost, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [post.title, post.summary, post.projectName, post.type, post.label].some((field) =>
    field.toLowerCase().includes(q),
  );
}

/** Text with each person or partner the post names linked to their public page (a person's LinkedIn). */
export function MentionText({ text, post, className }: { text: string; post: ProjectPost; className?: string }) {
  return (
    <span className={className}>
      {linkMentions(text, post.mentions).map((part, i) =>
        part.url ? (
          <a key={i} href={part.url} className="writing-mention" target="_blank" rel="noopener noreferrer">
            {part.text}
          </a>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </span>
  );
}

/** A post's link: in-site for its page here, a new tab for its page on the project's own site. */
export function PostLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return isExternalHref(href) ? (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : (
    <Link to={href} className={className}>
      {children}
    </Link>
  );
}

/**
 * One command-center post as a numbered writing row: project and kind (or an event's label) above the title. The
 * title is the link, since the summary holds links of its own (the people and partners it names).
 */
export function JournalRow({ post, index, showLabel = false }: { post: ProjectPost; index: number; showLabel?: boolean }) {
  const href = projectPostHref(post);
  const plain = post.title.replace(/\*([^*]+)\*/g, '$1');
  const title = <FlowText as="span" text={plain}>{plain}</FlowText>;
  const tag = showLabel && post.label ? `${post.projectName} · ${post.label}` : `${post.projectName} · ${post.type}`;
  return (
    <div className="writing-row writing-row-static writing-row-tagged">
      <span className="writing-index lab-mono">{String(index + 1).padStart(2, '0')}</span>
      <span className="writing-date lab-mono">{projectPostDate(post)}</span>
      <span className="writing-project lab-mono">{tag}</span>
      {href ? (
        <PostLink href={href} className="writing-name writing-name-link">
          {title}
        </PostLink>
      ) : (
        <span className="writing-name">{title}</span>
      )}
      {post.summary ? <MentionText text={post.summary} post={post} className="writing-excerpt" /> : null}
    </div>
  );
}
