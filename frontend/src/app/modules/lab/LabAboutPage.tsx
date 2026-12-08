import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { PageSeo } from '@/seo/PageSeo';
import { ABOUT_PAGE_SEO } from '@/seo/pageSeoConfig';
import { LabAbout, LabExperience } from './LabStory';
import './lab.css';
import './story.css';

/** /about (TASK-DB-0168): the about text /admin edits and work history (Roles), moved off the homepage. */
export function LabAboutPage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  return (
    <div className="lab-root about-page">
      <PageSeo {...ABOUT_PAGE_SEO} />
      <main>
        <LabAbout headingLevel={1} />
        <LabExperience />
      </main>
    </div>
  );
}
