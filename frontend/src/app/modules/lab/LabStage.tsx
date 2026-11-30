import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { LabBackdrop, type BackdropVariant } from './LabBackdrop';
import { LabCursor } from './LabCursor';
import { LabBar } from './LabHeader';
import { scrollStageToTop, setStageLenis } from './stageScroll';
import { PortfolioProvider } from '../../portfolios/PortfolioContext';
import './lab.css';

/** Each part of the site has its own body in the sky: the black hole on /lab and /work, the pulsar on /contact, the red supergiant on /blogs and the star system on /research. */
function backdropFor(pathname: string): BackdropVariant {
  if (pathname.startsWith('/contact')) return 'pulsar';
  if (pathname.startsWith('/blogs') || pathname.startsWith('/events') || pathname.startsWith('/news') || pathname.startsWith('/posts')) return 'giant';
  if (pathname.startsWith('/research')) return 'system';
  return 'hole';
}

/** An article or paper: the text needs the whole width, so the body moves to the corner. */
function isReadingPage(pathname: string): boolean {
  return /^\/(research\/(papers|sources)|blogs|posts)\/[^/]+/.test(pathname);
}

/** The writing and research lists keep their flowing text, round a smaller body. */
function isListPage(pathname: string): boolean {
  return /^\/(blogs|research|events|news)\/?$/.test(pathname);
}

const EASE = [0.2, 0.7, 0.1, 1] as const;

/** Smooth wheel scrolling on every page of the stage, not only the homepage; skipped for reduced motion. */
function useLenis() {
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (reduceMotion) return;
    const lenis = new Lenis({ autoRaf: true, anchors: true });
    setStageLenis(lenis);
    return () => {
      setStageLenis(null);
      lenis.destroy();
    };
  }, [reduceMotion]);
}

/**
 * The shared frame for the lab pages (/lab, /work/:slug, /contact). The black-hole backdrop and
 * the header stay mounted while the page changes, so moving between them only fades the content.
 */
export function LabStage() {
  const location = useLocation();
  const variant = backdropFor(location.pathname);
  const reading = isReadingPage(location.pathname);
  const list = isListPage(location.pathname);
  const outlet = useOutlet();
  const reduceMotion = useReducedMotion();
  useLenis();
  const lastPath = useRef(location.pathname);
  const [cursorActive, setCursorActive] = useState(false);
  const handleCursorActive = useCallback((active: boolean) => setCursorActive(active), []);

  // Opening another page scrolls the new one to the top, smoothly. A link to a section (#hash) or a
  // change of query on the same page leaves the scroll alone.
  useEffect(() => {
    if (lastPath.current === location.pathname) return;
    lastPath.current = location.pathname;
    if (!location.hash) scrollStageToTop();
  }, [location.pathname, location.hash]);

  // The stage is always dark, so the dark variants of the paper figures and styles apply here.
  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains('dark')) return;
    root.classList.add('dark');
    return () => root.classList.remove('dark');
  }, []);

  return (
    <PortfolioProvider portfolioId="endtoend-engineer">
    <div className={`lab-stage${cursorActive ? ' lab-has-cursor' : ''}`}>
      <LabCursor onActiveChange={handleCursorActive} />
      <LabBackdrop variant={variant} corner={reading} compact={list} />
      <LabBar />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          className="lab-stage-page"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -14 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {outlet}
        </motion.div>
      </AnimatePresence>
    </div>
    </PortfolioProvider>
  );
}
