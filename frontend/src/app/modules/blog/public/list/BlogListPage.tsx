import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useBlogCategories, useBlogData } from '@/modules/blog/data/blogData';
import { filterBlogsBySearch } from '@/modules/blog/lib/blogListFilters';
import {
  buildBlogsPathWithCategory,
  resolveBlogCategoryId,
  resolveCategoryFromSearchParam,
} from '@/modules/blog/lib/blogCategoryNav';
import { usePortfolio } from '@/portfolios/PortfolioContext';
import { BlogListHead } from '@/seo/BlogListHead';
import { FlowText } from '@/modules/lab/FlowText';
import { useProjectPosts, type ProjectPost } from '@/lib/projectPosts';
import { linkMentions } from '@/lib/latestFeed';
import '@/modules/lab/lab.css';
import './writing.css';

/** "November 2026" for a day or month, "2026" for a year; the same shape as the blog's own dates. */
function projectPostDate(post: ProjectPost): string {
  if (!post.date) return '';
  const at = new Date(`${post.date}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return '';
  if (post.datePrecision === 'year') return String(at.getUTCFullYear());
  return at.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function matchesQuery(post: ProjectPost, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [post.title, post.summary, post.projectName, post.type].some((field) => field.toLowerCase().includes(q));
}

/** A project post's summary, with each person or partner it names linked to their public page. */
function MentionText({ post }: { post: ProjectPost }) {
  return (
    <span className="writing-excerpt">
      {linkMentions(post.summary, post.mentions).map((part, i) =>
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

/**
 * Posts from the owner's projects (command center), each tagged by project. The title opens the post on that
 * project's site; names in the summary link to the people and partners themselves.
 */
function ProjectPostRows({ posts }: { posts: ProjectPost[] }) {
  return (
    <section className="writing-projects" aria-labelledby="writing-projects-title">
      <h2 id="writing-projects-title" className="writing-kicker lab-mono">
        From the projects · {posts.length}
      </h2>
      <ol className="writing-list">
        {posts.map((post, index) => {
          const title = <FlowText as="span" text={post.title}>{post.title}</FlowText>;
          return (
            <li key={`${post.project}-${post.id}`}>
              <div className="writing-row writing-row-static">
                <span className="writing-index lab-mono">{String(index + 1).padStart(2, '0')}</span>
                <span className="writing-date lab-mono">{projectPostDate(post)}</span>
                <span className="writing-project lab-mono">
                  {post.projectName} · {post.type}
                </span>
                {post.url ? (
                  <a href={post.url} className="writing-name writing-name-link" target="_blank" rel="noopener noreferrer">
                    {title}
                  </a>
                ) : (
                  <span className="writing-name">{title}</span>
                )}
                {post.summary ? <MentionText post={post} /> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** The writing index: a search line, text topic filters, and numbered rows; then the project posts. */
export function BlogListPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { pathTo } = usePortfolio();
  const categories = useBlogCategories();
  const { blogs, isLoading } = useBlogData();
  const blogsPath = pathTo('/blogs');
  const selected = useMemo(
    () => resolveCategoryFromSearchParam(searchParams.get('category'), categories),
    [searchParams, categories],
  );
  const [query, setQuery] = useState('');

  const topics = useMemo(() => categories.filter((c) => c.id !== 'all'), [categories]);
  const inTopic = useMemo(
    () =>
      selected === 'all'
        ? blogs
        : blogs.filter((blog) => resolveBlogCategoryId(blog.category, categories) === selected),
    [blogs, selected, categories],
  );
  const visible = useMemo(() => filterBlogsBySearch(inTopic, query), [inTopic, query]);
  const { posts: projectPosts } = useProjectPosts();
  // Project posts have no blog topic, so they show under All only.
  const visibleProjectPosts = useMemo(
    () => (selected === 'all' ? projectPosts.filter((post) => matchesQuery(post, query)) : []),
    [projectPosts, selected, query],
  );

  return (
    <div className="writing">
      <BlogListHead />
      <header className="writing-head">
        <p className="writing-kicker lab-mono">Writing · {blogs.length} posts</p>
        <h1 className="writing-title">
          <FlowText as="span" text="Notes from building it.">
            Notes from <em>building</em> it.
          </FlowText>
        </h1>
      </header>

      <div className="writing-tools">
        <label className="sr-only" htmlFor="writing-search">
          Search writing
        </label>
        <input
          id="writing-search"
          className="writing-search"
          type="search"
          placeholder="Search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <nav className="writing-topics" aria-label="Topics">
          {[{ id: 'all', label: 'All' }, ...topics].map((topic) => (
            <button
              key={topic.id}
              type="button"
              className="writing-topic"
              aria-pressed={selected === topic.id}
              onClick={() => navigate(buildBlogsPathWithCategory(blogsPath, topic.id))}
            >
              {topic.label}
            </button>
          ))}
        </nav>
      </div>

      {isLoading && blogs.length === 0 ? (
        <p className="writing-empty lab-mono">Loading</p>
      ) : visible.length === 0 ? (
        visibleProjectPosts.length ? null : <p className="writing-empty">Nothing matches yet.</p>
      ) : (
        <ol className="writing-list">
          {visible.map((blog, index) => {
            const id = blog.id;
            return (
              <li key={id}>
                <Link to={pathTo(`/blogs/${id}`)} className="writing-row">
                  <span className="writing-index lab-mono">{String(index + 1).padStart(2, '0')}</span>
                  <span className="writing-date lab-mono">{blog.date}</span>
                  <FlowText as="span" className="writing-name" text={blog.title}>{blog.title}</FlowText>
                  {blog.excerpt ? <FlowText as="span" className="writing-excerpt" text={blog.excerpt}>{blog.excerpt}</FlowText> : null}
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      {visibleProjectPosts.length ? <ProjectPostRows posts={visibleProjectPosts} /> : null}
    </div>
  );
}
