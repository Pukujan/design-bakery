import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageSeo } from '@/seo/PageSeo';
import { HOME_PAGE_SEO } from '@/seo/pageSeoConfig';
import { LabHero } from './LabHero';
import { LabWork } from './LabWork';
import { LabMarquee } from './LabMarquee';
import { LabCapabilities } from './LabStory';
import { LabLatest } from './LabLatest';
import './lab.css';

/** The homepage (TASK-DB-0098), served at / and /lab. About and Roles live on /about. */
export function LabHome() {
  const { hash } = useLocation();
  const navigate = useNavigate();

  // Keep existing /#experience deep links working after Roles moved to /about.
  useEffect(() => {
    if (hash === '#experience') navigate('/about#experience', { replace: true });
  }, [hash, navigate]);

  return (
    <div className="lab-root">
      <PageSeo {...HOME_PAGE_SEO} />

      <main>
        <LabHero />
        <LabMarquee>
          Software you can <em>trust</em> — built end to end —
        </LabMarquee>
        <LabCapabilities />
        <LabWork />
        <LabLatest />
      </main>

      <footer className="lab-footer lab-mono">
        <span>Design Baker · {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
