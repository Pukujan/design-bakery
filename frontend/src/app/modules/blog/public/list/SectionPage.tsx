import { PageSeo } from '@/seo/PageSeo';
import { EVENTS_PAGE_SEO, NEWS_PAGE_SEO } from '@/seo/pageSeoConfig';
import { FlowText } from '@/modules/lab/FlowText';
import { useSectionPosts } from '@/lib/projectPosts';
import { ProjectPostRow } from './ProjectPostRow';
import '@/modules/lab/lab.css';
import './writing.css';

const SECTIONS = {
  events: { title: 'Events', seo: EVENTS_PAGE_SEO },
  news: { title: 'News', seo: NEWS_PAGE_SEO },
} as const;

/**
 * Events and News (TASK-DB-0170): the owner's command-center posts of that kind from every project, in the writing
 * index's numbered rows. An event shows its label (an award, or when it is) beside the project.
 */
export function SectionPage({ section }: { section: keyof typeof SECTIONS }) {
  const { title, seo } = SECTIONS[section];
  const { posts, isLoading } = useSectionPosts(section);

  return (
    <div className="writing">
      <PageSeo {...seo} />
      <header className="writing-head">
        <h1 className="writing-title">
          <FlowText as="span" text={title}>
            {title}
          </FlowText>
        </h1>
      </header>

      {isLoading ? (
        <p className="writing-empty lab-mono">Loading</p>
      ) : posts.length === 0 ? (
        <p className="writing-empty">Nothing yet.</p>
      ) : (
        <ol className="writing-list">
          {posts.map((post, index) => (
            <li key={`${post.project}-${post.id}`}>
              <ProjectPostRow post={post} index={index} showLabel={section === 'events'} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export const EventsPage = () => <SectionPage section="events" />;
export const NewsPage = () => <SectionPage section="news" />;
