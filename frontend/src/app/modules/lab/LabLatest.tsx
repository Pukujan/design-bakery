import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useBlogCategories, useBlogData } from '@/modules/blog/data/blogData';
import { resolveBlogCategoryId } from '@/modules/blog/lib/blogCategoryNav';
import { usePortfolio } from '@/portfolios/PortfolioContext';
import { useProjectPosts } from '../../lib/projectPosts';
import { blogToFeedItem, mergeFeed, projectPostToFeedItem, sectionOf, type FeedItem } from '../../lib/latestFeed';
import './latest.css';

const EASE = [0.2, 0.7, 0.1, 1] as const;

function LatestCard({ item, index }: { item: FeedItem; index: number }) {
  const reduceMotion = useReducedMotion();
  const body = (
    <>
      <figure className="latest-media">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="latest-poster" aria-hidden="true">{item.tag}</span>
        )}
        <span className="latest-tag lab-mono">{item.tag}</span>
      </figure>
      <div className="latest-content">
        <p className="latest-type lab-mono">{item.type}</p>
        <h3 className="latest-title">{item.title}</h3>
      </div>
    </>
  );
  const card = !item.href ? (
    <div className="latest-card">{body}</div>
  ) : item.external ? (
    <a className="latest-card" href={item.href} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  ) : (
    <Link className="latest-card" to={item.href}>
      {body}
    </Link>
  );
  return (
    <motion.li
      className="latest-item"
      initial={reduceMotion ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{ duration: 0.6, ease: EASE, delay: (index % 3) * 0.08 }}
    >
      {card}
    </motion.li>
  );
}

/**
 * The homepage's latest strip (after obvious.com's Ideas): this site's blog posts and the owner's project
 * posts from the command center, newest first, five cards. Hidden when there is nothing to show.
 */
export function LabLatest() {
  const { blogs } = useBlogData();
  const categories = useBlogCategories();
  const { posts } = useProjectPosts();
  const { pathTo } = usePortfolio();

  const items = useMemo(() => {
    const label = (category: string | undefined) => {
      const id = resolveBlogCategoryId(category ?? '', categories);
      return categories.find((c) => c.id === id)?.label ?? 'Writing';
    };
    return mergeFeed(
      blogs.map((blog) => blogToFeedItem(blog, label, (id) => pathTo(`/blogs/${id}`))),
      posts.filter((post) => sectionOf(post.kind)).map(projectPostToFeedItem),
    );
  }, [blogs, categories, posts, pathTo]);

  if (!items.length) return null;

  return (
    <section className="latest" id="latest" aria-labelledby="latest-title">
      <header className="latest-head">
        <div>
          <p className="story-kicker lab-mono">Latest</p>
          <h2 id="latest-title" className="story-headline">
            Notes from the studio and the projects.
          </h2>
        </div>
        <nav className="latest-links lab-mono" aria-label="Latest">
          <Link to={pathTo('/blogs')}>Writing</Link>
          <Link to={pathTo('/journal')} className="latest-explore">
            Journal
          </Link>
        </nav>
      </header>
      <ol className="latest-grid" role="list">
        {items.map((item, index) => (
          <LatestCard key={item.key} item={item} index={index} />
        ))}
      </ol>
    </section>
  );
}
