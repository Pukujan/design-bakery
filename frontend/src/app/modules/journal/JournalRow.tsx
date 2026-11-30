import { Link } from 'react-router-dom';
import { FlowText } from '@/modules/lab/FlowText';
import { isExternalHref, projectPostHref, shortDate, type ProjectPost } from '@/lib/latestFeed';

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
 * One Journal post as a row (owner, 2026-11-30: "Yes, strip them"): a plain date ("Jan 27") and the title, the whole
 * row a link. No numbers, no project or kind labels, no summary or venue line.
 */
export function JournalRow({ post }: { post: ProjectPost }) {
  const href = projectPostHref(post);
  const plain = post.title.replace(/\*([^*]+)\*/g, '$1');
  const inner = (
    <>
      <span className="journal-row-date">{shortDate(post)}</span>
      <FlowText as="span" className="journal-row-title" text={plain}>
        {plain}
      </FlowText>
    </>
  );
  return href ? (
    <PostLink href={href} className="journal-row">
      {inner}
    </PostLink>
  ) : (
    <div className="journal-row journal-row-static">{inner}</div>
  );
}
