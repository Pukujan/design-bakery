import { PageSeo } from '@/seo/PageSeo';
import { ABOUT_PAGE_SEO } from '@/seo/pageSeoConfig';
import { LabAbout } from './LabStory';
import './lab.css';
import './story.css';

/** /about (TASK-DB-0168): the about text /admin edits (engineering_about_content), moved off the homepage. */
export function LabAboutPage() {
  return (
    <div className="lab-root about-page">
      <PageSeo {...ABOUT_PAGE_SEO} />
      <main>
        <LabAbout headingLevel={1} />
      </main>
    </div>
  );
}
