import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';

const LOGO_FONTS = ['var(--lab-display)', 'var(--lab-serif)', 'var(--lab-mono)'] as const;

/** The logo's last letter cycles through the three type families. */
export function LabLogo() {
  const reduceMotion = useReducedMotion();
  const [fontIndex, setFontIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => setFontIndex((i) => (i + 1) % LOGO_FONTS.length), 1100);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  return (
    <Link to="/" className="lab-logo" aria-label="Design Bakery, home">
      D
      <motion.span
        key={fontIndex}
        className="lab-logo-glyph"
        style={{ fontFamily: LOGO_FONTS[fontIndex], fontStyle: fontIndex === 1 ? 'italic' : 'normal' }}
        initial={reduceMotion ? false : { y: '-40%', opacity: 0 }}
        animate={{ y: '0%', opacity: 1 }}
        transition={{ duration: 0.35 }}
      >
        B
      </motion.span>
    </Link>
  );
}

/** The top bar on every lab-styled page: the logo, then the six places a visitor goes (inline sliding rail on narrow viewports). */
export function LabBar() {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="lab-bar">
      <LabLogo />
      <div className="lab-nav-wrap" data-open={open}>
        <nav id="lab-nav-rail" className="lab-nav lab-mono" aria-label="Site" onClick={close}>
          <Link to="/#work">Work</Link>
          <Link to="/about">About</Link>
          <Link to="/blogs">Writing</Link>
          <Link to="/research">Research</Link>
          <Link to="/journal">Journal</Link>
          <Link to="/contact">Contact</Link>
        </nav>
        {!open ? (
          <Link to="/#work" className="lab-nav-primary lab-mono">
            Work
          </Link>
        ) : null}
        <button
          type="button"
          className="lab-nav-toggle lab-mono"
          aria-expanded={open}
          aria-controls="lab-nav-rail"
          onClick={() => setOpen((was) => !was)}
        >
          {open ? 'Close ←' : 'Menu →'}
        </button>
      </div>
    </header>
  );
}
