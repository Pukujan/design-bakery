import { Link, useParams } from 'react-router-dom';
import { useProjectPosts } from '@/lib/projectPosts';
import { sectionOf } from '@/lib/latestFeed';
import { Article } from '@/modules/lab/Article';
import { PageSeo } from '@/seo/PageSeo';
import { SITE_NAME } from '@/seo/siteSeoDefaults';
import { MentionText, projectPostDate } from './JournalRow';
import '@/modules/lab/lab.css';
import '@/modules/blog/public/list/writing.css';
import '@/modules/lab/post.css';

/**
 * /journal/<project>/<slug> (TASK-DB-0170): a Journal post whose project has no post page of its own (Design
 * Bakery's own posts, Owlswift's until its pages exist). The body is markdown in the article type: paragraphs,
 * quotes, lists; the post's links close it as its sources. Back goes to its part of the Journal.
 */
export function JournalPostPage() {
  const { project, slug } = useParams<{ project: string; slug: string }>();
  const { posts, isLoading } = useProjectPosts();
  const post = posts.find((p) => p.project === project && p.slug === slug);
  const part = post ? sectionOf(post.kind) : null;
  const back = part ? `/journal?tab=${part}` : '/journal';

  if (!post) {
    return (
      <article className="writing post">
        <Link to="/journal" className="post-back lab-mono">
          ← Journal
        </Link>
        <p className="writing-empty">{isLoading ? 'Loading' : 'This post is not here.'}</p>
      </article>
    );
  }

  const meta = [post.projectName, post.type, projectPostDate(post)].filter(Boolean).join(' · ');
  return (
    <article className="writing post">
      <PageSeo
        title={`${post.title} | ${SITE_NAME}`}
        description={post.summary || post.title}
        canonicalPath={`/journal/${post.project}/${post.slug}`}
        ogImage={post.imageUrl ?? undefined}
        imageAlt={post.title}
      />
      <Link to={back} className="post-back lab-mono">
        ← Journal
      </Link>
      <p className="writing-kicker lab-mono">{meta}</p>
      <h1 className="post-title">{post.title}</h1>
      {post.summary ? <MentionText text={post.summary} post={post} className="post-lede" /> : null}
      {post.imageUrl ? <img className="post-cover" src={post.imageUrl} alt="" loading="lazy" decoding="async" /> : null}
      {post.body ? (
        <div className="post-body">
          <Article source={post.body} flow={false} />
        </div>
      ) : null}
      {post.links.length ? (
        <section className="post-sources" aria-labelledby="post-sources-title">
          <h2 id="post-sources-title" className="writing-kicker lab-mono">
            Sources
          </h2>
          <ol>
            {post.links.map((link) => (
              <li key={link.url}>
                <a href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
                <span className="post-source-host lab-mono">{new URL(link.url).hostname.replace(/^www\./, '')}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </article>
  );
}
