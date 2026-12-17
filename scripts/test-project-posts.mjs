// Offline checks for the command-center project posts (TASK-DB-0168): the server-side reader in
// backend/src/commandCenter/projectPosts.ts and the homepage strip's merge in frontend/src/app/lib/latestFeed.ts.
import assert from 'node:assert/strict';
import {
  clearProjectPostsCache,
  configFromEnv,
  loadProjectPosts,
  normalizeProjectPosts,
  parseSiteUrls,
  resolveBody,
  dedupeProjectPosts,
  crossPostKey,
} from '../backend/src/commandCenter/projectPosts.ts';
import { validateProjectPostFeed } from '../backend/src/commandCenter/projectPostValidation.ts';
import { creditLine, creditName, entityTargetsOf, linkEntitiesInMarkdown, parseJournalBody, parseStats, splitAccent, splitEntityRuns, splitFigure } from '../frontend/src/app/lib/journalBody.ts';
import { shortDate, mergeFeed, projectPostHref, projectPostToFeedItem, sectionOf } from '../frontend/src/app/lib/latestFeed.ts';

// Unset: the command center's own read API, no key. `off` or a bad address: no config, empty list, no request.
assert.equal(configFromEnv({}).baseUrl, 'https://content.design-bakery.com');
assert.equal(configFromEnv({}).apiKey, undefined);
assert.equal(configFromEnv({ COMMAND_CENTER_API_URL: 'off' }), null);
// Card links: Octo and NYC Map Agent post pages by default (command-center PR #10); Owlswift and Design Bakery none.
assert.deepEqual(configFromEnv({}).siteUrls, {
  octo: 'https://octodb.design-bakery.com/latest/{slug}',
  'nyc-map-agent': 'https://nyc.design-bakery.com/about/{slug}',
});
assert.equal(
  normalizeProjectPosts('nyc-map-agent', { posts: [{ id: 'x', slug: 'partner-bathrooms', title: 'Partner Bathrooms' }] }, configFromEnv({}).siteUrls['nyc-map-agent'])[0].url,
  'https://nyc.design-bakery.com/about/partner-bathrooms',
);
assert.deepEqual(await loadProjectPosts(null, () => assert.fail('must not fetch')), []);
assert.equal(configFromEnv({ COMMAND_CENTER_API_URL: 'not a url' }), null);
assert.deepEqual(validateProjectPostFeed('design-bakery', { site: 'design-bakery', posts: [{ id: 'x', title: 'Public' }] }), [{ id: 'x', title: 'Public' }]);
assert.throws(() => validateProjectPostFeed('octo', { site: 'design-bakery', posts: [] }), /envelope/);
assert.throws(() => validateProjectPostFeed('design-bakery', { site: 'design-bakery', posts: [{ id: 'x' }] }), /Incomplete/);
assert.throws(() => validateProjectPostFeed('design-bakery', { site: 'design-bakery', posts: [{ id: 'x', title: 'A' }, { id: 'x', title: 'B' }] }), /Duplicate/);

const config = configFromEnv({
  COMMAND_CENTER_API_URL: 'https://cc.example/',
  COMMAND_CENTER_API_KEY: 'k',
  COMMAND_CENTER_SITE_URLS: 'octo=https://octo.example/latest/{slug},owlswift=https://owl.example,nyc-map-agent=https://nyc.example/posts/{id}',
});
assert.equal(config.baseUrl, 'https://cc.example');
assert.deepEqual(config.projects, ['design-bakery']);
assert.deepEqual(parseSiteUrls('a=https://x, b = https://y ,c=ftp://z,=https://w'), { a: 'https://x', b: 'https://y' });

// Normalising: odd rows dropped, kind becomes a type word (label is not), the link follows the site template.
const octo = normalizeProjectPosts(
  'octo',
  {
    site: 'octo',
    posts: [
      {
        id: 'p1', slug: 'a', kind: 'story', title: 'A', summary: 's', date: '2026-11-20', date_precision: 'day', image_url: 'https://img/1.webp',
        mentions: [
          { kind: 'person', slug: 'ada', name: 'Ada Example', url: 'https://www.linkedin.com/in/ada-example', profile: false },
          { kind: 'partner', slug: 'club', name: 'Club', url: '/partners/club', profile: true },
          { kind: 'person', slug: 'nobody', name: 'No Link', url: null, profile: false },
          { name: '' },
        ],
      },
      { id: 'p2', slug: 'b-2', kind: 'event', label: 'Workshop', title: 'B', date: '2026-10-01', date_precision: 'month' },
      { id: 'p3', kind: 'goal', title: '' },
      { title: 'no id' },
      null,
    ],
  },
  config.siteUrls.octo,
);
assert.deepEqual(
  octo.map((p) => [p.id, p.type, p.url, p.projectName]),
  [
    ['p1', 'Story', 'https://octo.example/latest/a', 'Octo'],
    ['p2', 'Event', 'https://octo.example/latest/b-2', 'Octo'],
  ],
);
assert.equal(octo[1].datePrecision, 'month');
assert.deepEqual(octo[0].mentions, [
  { name: 'Ada Example', url: 'https://www.linkedin.com/in/ada-example', kind: 'person', slug: 'ada' },
  { name: 'Club', url: 'https://octo.example/partners/club', kind: 'partner', slug: 'club' },
  { name: 'No Link', url: null, kind: 'person', slug: 'nobody' },
]);

assert.deepEqual(octo[1].mentions, []);
assert.equal(
  normalizeProjectPosts('owlswift', { posts: [{ id: 1, title: 'x', mentions: [{ name: 'P', url: '/people/p' }] }] })[0].mentions[0].url,
  null,
  'a profile path on a site with no address has no link',
);
assert.equal(
  normalizeProjectPosts('design-bakery', { posts: [{ id: 1, title: 'x', mentions: [{ name: 'Pujan Bajracharya', url: '/people/pujan-bajracharya' }] }] })[0].mentions[0].url,
  '/about',
  'Pujan profile path resolves to /about on Design Bakery',
);
assert.deepEqual(normalizeProjectPosts('octo', { error: 'NOT_FOUND' }), []);
assert.equal(normalizeProjectPosts('nyc-map-agent', { posts: [{ id: 1, title: 'x' }] })[0].url, null, 'no site address, no link');
assert.equal(normalizeProjectPosts('nyc-map-agent', { posts: [{ id: 7, title: 'x' }] }, config.siteUrls['nyc-map-agent'])[0].url, 'https://nyc.example/posts/7');
assert.equal(
  normalizeProjectPosts('octo', { posts: [{ id: 'p9', title: 'no slug' }] }, config.siteUrls.octo)[0].url,
  'https://octo.example/',
  'a post without a slug opens the site, not a broken post address',
);

// Default config fetches only design-bakery so other project posts do not leak into Design Bakery.
clearProjectPostsCache();
const defaultSeen = [];
const defaultLoaded = await loadProjectPosts(config, async (url, init) => {
  defaultSeen.push([url, init.headers.authorization]);
  return { ok: true, json: async () => ({ posts: [{ id: 'db1', kind: 'event', title: 'DB event', date: '2026-11-14' }] }) };
});
assert.deepEqual(defaultSeen.map(([u]) => u.replace('https://cc.example', '')), ['/api/sites/design-bakery/posts']);
assert.equal(defaultSeen[0][1], 'Bearer k');
assert.equal(defaultLoaded.length, 1);
assert.equal(defaultLoaded[0].project, 'design-bakery');

// Loading with explicit multi-project list: the key goes in a header, a failing project gives nothing, results merge newest first.
clearProjectPostsCache();
const seen = [];
const multiConfig = { ...config, projects: ['design-bakery', 'octo', 'nyc-map-agent', 'owlswift'] };
const fetcher = async (url, init) => {
  seen.push([url, init.headers.authorization]);
  if (url.includes('/nyc-map-agent/')) throw new Error('down');
  if (url.includes('/design-bakery/')) return { ok: true, json: async () => ({ site: 'design-bakery', posts: [] }) };
  const posts = url.includes('/octo/')
    ? [{ id: 'o1', kind: 'update', title: 'Octo update', date: '2026-11-01' }]
    : [{ id: 'w1', kind: 'story', title: 'Owl story', date: '2026-11-25' }, { id: 'w2', kind: 'story', title: 'Undated' }];
  return { ok: true, json: async () => ({ posts }) };
};
const loaded = await loadProjectPosts(multiConfig, fetcher);
assert.deepEqual(loaded.map((p) => p.id), ['w1', 'o1', 'w2']);
assert.ok(seen.every(([, auth]) => auth === 'Bearer k'));
assert.deepEqual(seen.map(([url]) => url.replace('https://cc.example', '')), [
  '/api/sites/design-bakery/posts',
  '/api/sites/octo/posts',
  '/api/sites/nyc-map-agent/posts',
  '/api/sites/owlswift/posts',
]);
// Within the minute, the failing host is not asked again.
await loadProjectPosts(multiConfig, fetcher);
assert.equal(seen.length, 4, 'answers and failures are both kept for a minute');
assert.equal(loaded[0].url, 'https://owl.example');

// The strip: newest first, at most five, and both kinds shown when both exist.
const blog = (n, at) => ({ key: `b${n}`, tag: 'AI & ML', type: 'Article', title: `b${n}`, summary: '', imageUrl: null, href: `/blogs/${n}`, external: false, at, project: null });
const blogs = [1, 2, 3, 4, 5, 6].map((n) => blog(n, Date.UTC(2026, 10, 20 + n)));
const projects = loaded.map(projectPostToFeedItem);
const feed = mergeFeed(blogs, projects);
assert.equal(feed.length, 5);
assert.equal(feed.filter((item) => item.project).length, 2, 'two project posts are kept even when blog posts are newer');
const manyProjects = [1, 2, 3, 4, 5, 6].map((n) => ({ ...projects[0], key: `p${n}`, at: Date.UTC(2027, 0, n) }));
assert.equal(mergeFeed(blogs.slice(0, 1), manyProjects).filter((item) => !item.project).length, 1, 'one blog post is all there is');
assert.equal(mergeFeed(blogs, manyProjects).filter((item) => !item.project).length, 2, 'two blog posts are kept');
assert.deepEqual(feed.map((i) => i.at), [...feed.map((i) => i.at)].sort((a, b) => b - a), 'still newest first');
assert.deepEqual(mergeFeed(blogs, []).map((i) => i.key), ['b6', 'b5', 'b4', 'b3', 'b2']);
assert.deepEqual(mergeFeed([], []), []);
assert.equal(projects[0].external, true);



// The Journal's tabs (TASK-DB-0170, 0172): events → Events; news → News; articles and stories → Releases; goals,
// updates and partner cross-posts nowhere. Writing (the owner's blog) never holds these. The kind, slug, body, links and label pass through from the read API.
assert.deepEqual(
  ['event', 'news', 'story', 'update', 'goal', 'article', 'partner', 'other'].map(sectionOf),
  ['events', 'news', 'releases', null, null, 'releases', null, null],
);
const [article] = normalizeProjectPosts(
  'design-bakery',
  {
    posts: [
      {
        id: 'a1', slug: 'why-octo', kind: 'article', label: 'Essay', title: 'Why Octo', summary: 's',
        body: 'First paragraph.\n\n> A quote.', links: [{ label: 'Paper', url: 'https://example.org/p' }, { label: 'bad', url: '/x' }, { url: 'https://y' }],
        topics: [{ slug: 'agent-security', label: 'Agent security & keys' }, { slug: 'Bad Topic!', label: 'Ignored' }],
        backlinks: [{ slug: 'related-post', kind: 'event', title: 'Related Event', date: '2026-12-09' }, { slug: 'Bad Slug', title: 'Ignored' }],
      },
    ],
  },
  undefined,
);
assert.deepEqual(
  [article.kind, article.type, article.slug, article.label, article.body, article.links, article.url],
  ['article', 'Article', 'why-octo', 'Essay', 'First paragraph.\n\n> A quote.', [{ label: 'Paper', url: 'https://example.org/p' }], null],
);
assert.deepEqual(article.topics, [{ slug: 'agent-security', label: 'Agent security & keys' }]);
assert.deepEqual(article.backlinks, [{ slug: 'related-post', kind: 'event', title: 'Related Event', date: '2026-12-09' }]);
assert.deepEqual(normalizeProjectPosts('octo', { posts: [{ id: 1, title: 't' }] })[0].topics, []);
assert.deepEqual(normalizeProjectPosts('octo', { posts: [{ id: 1, title: 't' }] })[0].backlinks, []);
assert.equal(normalizeProjectPosts('octo', { posts: [{ id: 1, title: 't', kind: 'news', slug: 'Bad Slug' }] })[0].slug, null);
assert.equal(normalizeProjectPosts('octo', { posts: [{ id: 1, title: 't', kind: 'news' }] })[0].type, 'News');
// A post with no page on its own site gets its page here; one with a site page links there; neither, no link.
assert.equal(projectPostHref(article), '/journal/design-bakery/why-octo');
assert.equal(projectPostHref({ url: 'https://octodb.design-bakery.com/latest/x', project: 'octo', slug: 'x' }), 'https://octodb.design-bakery.com/latest/x');
assert.equal(projectPostHref({ url: null, project: 'owlswift', slug: null }), null);
const articleCard = projectPostToFeedItem({ ...article, mentions: [] });
assert.deepEqual([articleCard.href, articleCard.external], ['/journal/design-bakery/why-octo', false]);

// Story-page conventions shared with the command center (TASK-DB-0170).
const blocks = parseJournalBody(
  [
    'First paragraph with a [Journal link](/journal/octo/railway-breach).',
    '',
    '> "Any control the agent can edit is only a suggestion." — Dick Hardt, OAuth co-author',
    '',
    '![Winners and mentors · Photo: Kristin Scholten](https://x/a.jpg)',
    '',
    '![The walk · Photo: Jenny Liu](https://x/b.jpg)',
    'Between the pictures.',
    '![Alone](https://x/c.jpg)',
    ':::stats 17 | Checkpoints from one walk ;; 6 of 8 | Signs read exactly ;; 472 | Stations still to walk :::',
    '> A plain blockquote without a name stays markdown.',
  ].join('\n'),
);
assert.deepEqual(blocks.map((b) => b.type), ['markdown', 'quote', 'gallery', 'markdown', 'gallery', 'stats', 'markdown']);
assert.deepEqual(blocks[1], { type: 'quote', text: 'Any control the agent can edit is only a suggestion.', name: 'Dick Hardt', role: 'OAuth co-author' });
assert.deepEqual(blocks[2].photos, [
  { url: 'https://x/a.jpg', caption: 'Winners and mentors', credit: 'Photo: Kristin Scholten' },
  { url: 'https://x/b.jpg', caption: 'The walk', credit: 'Photo: Jenny Liu' },
]);
assert.deepEqual(blocks[4].photos, [{ url: 'https://x/c.jpg', caption: 'Alone', credit: '' }]);
assert.deepEqual(blocks[5].stats.map((x) => x.value), ['17', '6 of 8', '472']);
assert.deepEqual(parseStats('bad ;; 3 | ok'), [{ value: '3', label: 'ok' }]);
assert.deepEqual(parseJournalBody('![NYC Map Agent · the map you can ask · Project art](https://x/d.jpg)')[0].photos[0], {
  url: 'https://x/d.jpg', caption: 'NYC Map Agent · the map you can ask', credit: 'Project art',
});
assert.deepEqual(parseJournalBody('> quote — Name')[0], { type: 'quote', text: 'quote', name: 'Name', role: '' });
assert.deepEqual(parseJournalBody('[Watch Vidal Nikko Luchana\u2019s workshop](https://www.youtube.com/watch?v=NLx6gkPAQgM)'), [
  { type: 'youtube-video', label: 'Watch Vidal Nikko Luchana\u2019s workshop', videoId: 'NLx6gkPAQgM' },
]);
assert.deepEqual(parseJournalBody('[Watch talk](https://youtu.be/NLx6gkPAQgM?si=abc)'), [
  { type: 'youtube-video', label: 'Watch talk', videoId: 'NLx6gkPAQgM' },
]);
assert.deepEqual(parseJournalBody(''), []);
// Pictures on the command center's host become absolute; Octo's own links point at their Journal pages here.
assert.equal(
  resolveBody('![a](/_site/posts/x.jpg) [b](/latest/black-october) [c](/latest/Bad Slug)', 'octo', 'https://cc'),
  '![a](https://cc/_site/posts/x.jpg) [b](/journal/octo/black-october) [c](/latest/Bad Slug)',
);
assert.equal(resolveBody('[b](/latest/x)', 'nyc-map-agent', 'https://cc'), '[b](/latest/x)');
const [talkPost] = normalizeProjectPosts(
  'octo',
  {
    posts: [
      {
        id: 't', title: 'T', image_url: '/_site/posts/hero.jpg', image_caption: 'Caption · Photo: X',
        links: [
          { role: 'talk', title: 'Agents as untrusted', speaker: 'Dick Hardt', url: 'https://youtube.com/watch?v=1&t=60', image: '/_site/posts/frame.jpg' },
          { label: 'Source', url: 'https://example.org' },
        ],
      },
    ],
  },
  undefined,
  'https://cc',
);
assert.equal(talkPost.imageUrl, 'https://cc/_site/posts/hero.jpg');
assert.equal(talkPost.imageCaption, 'Caption · Photo: X');
assert.deepEqual(talkPost.links[0], {
  label: 'Agents as untrusted', url: 'https://youtube.com/watch?v=1&t=60', role: 'talk', speaker: 'Dick Hardt', title: 'Agents as untrusted', image: 'https://cc/_site/posts/frame.jpg',
});

const videoNormalized = normalizeProjectPosts(
  'design-bakery',
  {
    posts: [
      { id: 'v1', title: 'V1', video_url: 'https://content.design-bakery.com/_site/nyc/gismo-presentation.mp4' },
      { id: 'v2', title: 'V2', video_url: '/_site/nyc/gismo-presentation.mp4' },
      { id: 'v3', title: 'V3', video_url: 'javascript:alert(1)' },
    ],
  },
  undefined,
  'https://cc',
);
assert.equal(videoNormalized[0].videoUrl, 'https://content.design-bakery.com/_site/nyc/gismo-presentation.mp4');
assert.equal(videoNormalized[1].videoUrl, 'https://cc/_site/nyc/gismo-presentation.mp4');
assert.equal(videoNormalized[2].videoUrl, null);

// A post cross-posted to several sites shows once on Design Bakery, from the first project in the list.
const copy = (project, id, title = 'Best Overall at GISMO', kind = 'event', date = '2026-11-14') =>
  normalizeProjectPosts(project, { posts: [{ id, title, kind, date }] })[0];
const deduped = dedupeProjectPosts(
  [copy('nyc-map-agent', 'n'), copy('design-bakery', 'd'), copy('octo', 'o', 'Other title'), copy('owlswift', 'w', 'Best Overall at GISMO', 'news')],
  ['design-bakery', 'octo', 'nyc-map-agent', 'owlswift'],
);
assert.deepEqual(deduped.map((p) => p.id), ['d', 'o', 'w'], 'same kind, date and title is one post; the Design Bakery copy wins; order kept');

// The lime serif word in titles, quotes and headings, and the serif word in a figure.
assert.deepEqual(splitAccent('Best Overall at *GISMO*'), { before: 'Best Overall at ', accent: 'GISMO', after: '' });
assert.deepEqual(splitAccent('No accent'), { before: 'No accent', accent: '', after: '' });
assert.deepEqual(splitFigure('6 of 8'), { before: '6', accent: 'of', after: '8' });
assert.deepEqual(splitFigure('472'), { before: '472', accent: '', after: '' });

// Credits: no stamps on pictures; one plain line at the end of the story.
assert.equal(creditName('Photo: Kristin Scholten, LinkedIn'), 'Kristin Scholten');
assert.equal(creditName('Photo by Daytona'), 'Daytona');
assert.equal(creditLine('Photo: Kristin Scholten, LinkedIn', []), 'Top photo by Kristin Scholten.');
assert.equal(creditLine('', ['Photo: Kristin Scholten', 'Photo by Daytona']), 'Photos by Kristin Scholten and Daytona.');
assert.equal(creditLine('Photo: A', ['Photo: A', 'Photo: B']), 'Photos by A and B.');
assert.equal(creditLine('Photo: A', ['Photo: B', 'Photo: C']), 'Top photo by A. Other photos by B and C.');
assert.equal(creditLine('', []), '');

// Merging by moment (command-center #15): copies of one happening under different titles are one post, the Design
// Bakery copy wins; a recurring event on two dates stays two; two different articles on one moment stay two.
const order = ['design-bakery', 'octo', 'nyc-map-agent', 'owlswift'];
const at = (project, id, title, extra = {}) =>
  normalizeProjectPosts(project, { posts: [{ id, title, kind: 'event', date: '2026-11-14', moment: 'gismo-best-overall', ...extra }] })[0];
const gismo = dedupeProjectPosts(
  [
    at('nyc-map-agent', 'n', 'Best Overall at GISMO'),
    at('design-bakery', 'd', 'Best Overall at the GISMO NYC GeoAI Hackathon'),
    at('octo', 'o', 'NYC Map Agent at the GISMO GeoAI Hackathon'),
    at('nyc-map-agent', 'j1', 'BetaNYC Jelly Session', { moment: null, date: '2026-12-10' }),
    at('nyc-map-agent', 'j2', 'BetaNYC Jelly Session', { moment: null, date: '2026-12-17' }),
    at('nyc-map-agent', 'r1', 'Monthly meetup', { moment: 'monthly', date: '2026-10-01' }),
    at('octo', 'r2', 'Monthly meetup', { moment: 'monthly', date: '2026-11-01' }),
    at('design-bakery', 'a1', 'What October taught a studio', { kind: 'article', moment: 'black-october', date: '2026-11-30' }),
    at('octo', 'a2', 'Black October: the month AI keys became the target', { kind: 'article', moment: 'black-october', date: '2026-11-30' }),
    at('octo', 'g1', 'NYC Map Agent at the GISMO GeoAI Hackathon', { kind: 'news' }),
  ],
  order,
);
assert.deepEqual(gismo.map((p) => p.id), ['d', 'j1', 'j2', 'r1', 'r2', 'a1', 'a2', 'g1']);
assert.equal(at('octo', 'x', 'T', { moment: 'Bad Moment!' }).moment, null, 'a malformed moment is ignored');
assert.notEqual(crossPostKey(at('octo', 'x', 'A')), crossPostKey(at('octo', 'y', 'A', { moment: null })), 'no moment falls back to title and date');

// Journal list rows (owner, 2026-11-30, "Yes, strip them"): a plain short date.
assert.equal(shortDate({ date: '2027-01-27', datePrecision: 'day' }), 'Jan 27');
assert.equal(shortDate({ date: '2026-11-01', datePrecision: 'month' }), '', 'a month-precise post shows no day');
assert.equal(shortDate({ date: null, datePrecision: 'day' }), '');

// Inline entity linking in story intros and markdown bodies (first occurrence only, safe around headings/links/code).
const gismoEntities = entityTargetsOf({
  mentions: [
    { name: 'GISMO NYC', url: 'https://www.gismonyc.org/' },
    { name: 'Jenny Liu', url: 'https://www.linkedin.com/in/msjennyliu/' },
    { name: 'Pujan Bajracharya', url: '/about' },
  ],
  links: [
    { label: 'NYC Map Agent', url: 'https://www.design-bakery.com/work/nyc-map-agent' },
    { label: 'Event page', url: 'https://lu.ma/example' },
  ],
});
assert.deepEqual(
  gismoEntities.map((e) => e.name),
  ['Pujan Bajracharya', 'NYC Map Agent', 'GISMO NYC', 'Jenny Liu'],
  'filters generic link labels and sorts longest-first',
);
assert.deepEqual(
  splitEntityRuns('Congratulations to Pujan Bajracharya and Jenny Liu on NYC Map Agent at GISMO NYC.', gismoEntities),
  [
    { text: 'Congratulations to ' },
    { text: 'Pujan Bajracharya', href: '/about' },
    { text: ' and ' },
    { text: 'Jenny Liu', href: 'https://www.linkedin.com/in/msjennyliu/' },
    { text: ' on ' },
    { text: 'NYC Map Agent', href: 'https://www.design-bakery.com/work/nyc-map-agent' },
    { text: ' at ' },
    { text: 'GISMO NYC', href: 'https://www.gismonyc.org/' },
    { text: '.' },
  ],
);
const mdUsed = new Set();
assert.equal(
  linkEntitiesInMarkdown('## Jenny Liu\n\nPujan Bajracharya and Jenny Liu built `NYC Map Agent`. Jenny Liu presented.', gismoEntities, mdUsed),
  '## Jenny Liu\n\n[Pujan Bajracharya](/about) and [Jenny Liu](https://www.linkedin.com/in/msjennyliu/) built `NYC Map Agent`. Jenny Liu presented.',
);
assert.equal(
  linkEntitiesInMarkdown('Pujan Bajracharya returned later.', gismoEntities, mdUsed),
  'Pujan Bajracharya returned later.',
  'shared used set prevents re-linking across blocks',
);

console.log('Project posts checks passed.');
