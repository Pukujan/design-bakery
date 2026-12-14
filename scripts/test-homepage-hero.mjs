import assert from 'node:assert/strict';
import {
  DEFAULT_HOMEPAGE_HERO,
  loadApprovedHomepageHero,
  parseApprovedHomepageHero,
} from '../frontend/src/app/modules/lab/homepageHero.ts';

assert.deepEqual(DEFAULT_HOMEPAGE_HERO, {
  title: 'Design Baker',
  description: 'AI Product Engineer · A one-person studio, from research to production',
  ctaLabel: 'Scroll for selected work',
  ctaPath: '#work',
});
assert.equal(parseApprovedHomepageHero({ site: 'design-bakery', homepage: null }), null);
assert.equal(parseApprovedHomepageHero({ site: 'octo', homepage: { title: 'Other site' } }), null);
assert.deepEqual(
  parseApprovedHomepageHero({
    site: 'design-bakery',
    homepage: { title: 'A considered long headline', description: 'Approved description', ctaLabel: 'See the work', ctaPath: '/work' },
  }),
  { title: 'A considered long headline', description: 'Approved description', ctaLabel: 'See the work', ctaPath: '/work' },
);
assert.deepEqual(
  parseApprovedHomepageHero({ site: 'design-bakery', homepage: { title: null, description: null, ctaLabel: 'External', ctaPath: '//other.test' } }),
  { title: null, description: null, ctaLabel: null, ctaPath: null },
  'nullable copy and unsafe CTA fields use the homepage defaults',
);

let requested;
const result = await loadApprovedHomepageHero(async (url, init) => {
  requested = { url: String(url), init };
  return Response.json({ site: 'design-bakery', homepage: { title: 'Live title', description: 'Live description' } });
}, 'https://journal.example/');
assert.deepEqual(result, { title: 'Live title', description: 'Live description', ctaLabel: null, ctaPath: null });
assert.equal(requested.url, 'https://journal.example/api/sites/design-bakery/homepage');
assert.equal(requested.init.cache, 'no-store');
console.log('Homepage hero checks passed.');
