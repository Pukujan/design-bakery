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
import { useSectionPosts, type ProjectPost } from '@/lib/projectPosts';
import { blogSortTimestamp } from '@/modules/blog/lib/blogPostDefaults';
import type { BlogSummary } from '@/modules/blog/data/blogData';
import { matchesProjectPost, ProjectPostRow } from './ProjectPostRow';
import '@/modules/lab/lab.css';
import './writing.css';

type WritingRow = { key: string; at: number; blog?: BlogSummary; article?: ProjectPost };

const articleTime = (post: ProjectPost) => (post.date ? Date.parse(`${post.date}T00:00:00Z`) || 0 : 0);

/**
 * The writing index: a search line, text topic filters, and numbered rows. This site's blog posts and the
 * articles from the owner's projects (command center, TASK-DB-0170) share one list, newest first; an article has
 * no blog topic, so it shows under All.
 */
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
  const { posts: articles } = useSectionPosts('writing');
  const rows = useMemo<WritingRow[]>(() => {
    const blogRows = visible.map((blog) => ({ key: `blog-${blog.id}`, at: blogSortTimestamp(blog), blog }));
    if (selected !== 'all') return blogRows;
    const articleRows = articles
      .filter((post) => matchesProjectPost(post, query))
      .map((post) => ({ key: `article-${post.project}-${post.id}`, at: articleTime(post), article: post }));
    if (!articleRows.length) return blogRows;
    return [...blogRows, ...articleRows]
      .map((row, order) => ({ row, order }))
      .sort((a, b) => b.row.at - a.row.at || a.order - b.order)
      .map(({ row }) => row);
  }, [visible, articles, selected, query]);

  return (
    <div className="writing">
      <BlogListHead />
      <header className="writing-head">
        <p className="writing-kicker lab-mono">Writing · {blogs.length + articles.length} posts</p>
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
      ) : rows.length === 0 ? (
        <p className="writing-empty">Nothing matches yet.</p>
      ) : (
        <ol className="writing-list">
          {rows.map((row, index) => (
            <li key={row.key}>
              {row.article ? (
                <ProjectPostRow post={row.article} index={index} />
              ) : row.blog ? (
                <Link to={pathTo(`/blogs/${row.blog.id}`)} className="writing-row">
                  <span className="writing-index lab-mono">{String(index + 1).padStart(2, '0')}</span>
                  <span className="writing-date lab-mono">{row.blog.date}</span>
                  <FlowText as="span" className="writing-name" text={row.blog.title}>{row.blog.title}</FlowText>
                  {row.blog.excerpt ? (
                    <FlowText as="span" className="writing-excerpt" text={row.blog.excerpt}>{row.blog.excerpt}</FlowText>
                  ) : null}
                </Link>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
