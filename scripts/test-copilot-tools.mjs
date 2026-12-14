/**
 * The copilot's tools that replaced the regex router: booking by voice as slots, stepping through a list, the tour, and a line for
 * someone else. The model decides when to call them; these checks are that the code around them holds the rules: a booking
 * button only after the name and the email were confirmed, "next" follows the page's list, the tour never repeats a stop.
 *
 * Runs against the compiled backend (pnpm --dir backend run build).
 */
import assert from 'node:assert/strict';

const root = new URL('..', import.meta.url);
let tools, state;
try {
  tools = await import(new URL('./backend/lib/copilot/tools.js', root).href);
  state = await import(new URL('./backend/lib/copilot/bookingState.js', root).href);
} catch {
  throw new Error('copilot tools: build the backend first (pnpm --dir backend run build)');
}
process.env.COPILOT_BOOKING_URL = 'https://cal.example/pujan';

const run = async (set, name, input = {}) => set[name].execute(input, { toolCallId: 't', messages: [] });
const make = (extra = {}) => {
  const actions = [];
  let flow = null;
  const tool = tools.makeTools((a) => actions.push(a), { canNavigate: true, voice: true, booking: { get: () => flow, set: (f) => { flow = f; } }, ...extra });
  return { tool, actions, flow: () => flow };
};

// 1. Booking: one tool per step; the code reads back before moving on and offers only the current step's tool.
{
  const { tool, actions, flow } = make();
  assert.deepEqual(state.bookingTools(null), ['booking_start']);
  assert.equal(tool.booking_finish, undefined, 'the button is not a tool the model can call');
  assert.equal((await run(tool, 'booking_start')).next, 'ask_name');
  assert.ok(actions.some((a) => a.kind === 'navigate' && a.path === '/contact' && a.go), 'starting the booking moves the page to Contact');
  assert.equal((await run(tool, 'booking_repeat')).next, 'ask_name', 'a line that is not an answer re-asks and stores nothing');
  assert.deepEqual(state.bookingTools(flow()), ['booking_give_name', 'booking_repeat', 'booking_cancel']);
  let r = await run(tool, 'booking_give_name', { name: 'Pujan' });
  assert.equal(r.next, 'confirm_name');
  assert.ok(r.say.includes('P, U, J, A, N'), 'the name is read back letter by letter');
  assert.deepEqual(state.bookingTools(flow()), ['booking_confirm_name', 'booking_repeat', 'booking_cancel']);
  r = await run(tool, 'booking_confirm_name', { correct: false, name: 'Pujon' });
  assert.equal(r.next, 'confirm_name', 'a corrected name is read back again');
  r = await run(tool, 'booking_confirm_name', { correct: true });
  assert.equal(r.next, 'ask_pronunciation');
  r = await run(tool, 'booking_give_pronunciation', { say: 'Poo-jun' });
  assert.equal(r.next, 'ask_email');
  r = await run(tool, 'booking_give_email', { email: 'Pujan3645@Gmail.com' });
  assert.equal(r.next, 'confirm_email');
  assert.ok(r.say.includes('P, U, J, A, N') && r.say.includes('gmail dot com'), r.say);
  assert.equal(actions.filter((a) => a.kind === 'book').length, 0, 'no button while the email is unconfirmed');
  r = await run(tool, 'booking_confirm_email', { correct: false, email: 'pujan@gmail.com' });
  assert.equal(r.next, 'confirm_email');
  r = await run(tool, 'booking_confirm_email', { correct: true });
  assert.equal(r.next, 'ask_area');
  assert.equal(actions.filter((a) => a.kind === 'book').length, 0, 'no button before the last step');
  r = await run(tool, 'booking_give_area', { area: 'Marketing' });
  assert.equal(r.ok, true, 'the last step shows the button');
  const book = actions.find((a) => a.kind === 'book');
  assert.ok(book && book.url.includes('name=Pujon') && book.url.includes('email=pujan%40gmail.com'), JSON.stringify(book));
  assert.equal(flow(), null, 'the flow ends after the button');
}

// 2. Cancel clears.
{
  const { tool, flow } = make();
  await run(tool, 'booking_start');
  await run(tool, 'booking_give_name', { name: 'Pujan' });
  await run(tool, 'booking_cancel');
  assert.equal(flow(), null);
}

// 3. Stepping through a list follows the page.
{
  const { tool, actions } = make({ page: { path: '/research/papers/db-r-2026-001' } });
  const r = await run(tool, 'step_list', { direction: 'next' });
  assert.equal(r.ok, true);
  assert.equal(actions.at(-1).path, '/research/papers/db-r-2026-002');
  const back = make({ page: { path: '/research/papers/db-r-2026-002' } });
  await run(back.tool, 'step_list', { direction: 'previous' });
  assert.equal(back.actions.at(-1).path, '/research/papers/db-r-2026-001');
  const none = make({ page: { path: '/contact' } });
  assert.equal((await run(none.tool, 'step_list', { direction: 'next' })).ok, false, 'a page in no list has no next');
}

// 3b. A summary is one step: the page's passages come back and the page follows them by itself.
{
  const { tool, actions } = make({ page: { path: '/research/papers/db-r-2026-010' } });
  const r = await run(tool, 'summarize_page');
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.ok(r.about.length > 40 && r.passages.length >= 1, 'it returns what the page is about and its passages');
  assert.equal(actions.filter((a) => a.kind === 'cite').length, r.passages.length, 'one pointer per passage, in order');
  assert.equal((await run(make({ page: { path: '/research' } }).tool, 'summarize_page')).ok, false, 'a list page is not summarised');
}

// 4. The tour skips what was already said.
{
  const first = make({ said: '' });
  const r1 = await run(first.tool, 'tour_next');
  assert.equal(r1.ok, true);
  const second = make({ said: `Let's start with ${r1.title}.` });
  const r2 = await run(second.tool, 'tour_next');
  assert.notEqual(r2.title, r1.title, 'the tour does not repeat a stop');
  // With the pages the visitor has been on, a stop only named (Maybe, recommended from the work list on 2026-11-27) is still
  // the next one; a stop they were taken to is skipped, and so is the page they are on.
  const named = make({ said: `${r1.title} is a good place to start.`, seen: ['/', '/#work'], page: { path: '/' } });
  const r3 = await run(named.tool, 'tour_next');
  assert.equal(r3.title, r1.title, 'a stop only named is still opened');
  const went = make({ said: '', seen: ['/', named.actions[0].path] });
  const r4 = await run(went.tool, 'tour_next');
  assert.notEqual(r4.title, r1.title, 'a stop already visited is skipped');
  assert.notEqual(r4.after, r1.title, 'and is not named as the one after');
  const here = make({ said: '', seen: [], page: { path: named.actions[0].path } });
  assert.notEqual((await run(here.tool, 'tour_next')).title, r1.title, 'the page on screen is not the next stop');
}

// 4b. The projects already named on a call, for the "do not pitch them again" note.
{
  const walk = await import(new URL('./backend/lib/copilot/walk.js', root).href);
  assert.deepEqual(walk.namedProjects('Riley takes calls. Maybe is the one to try first.', ['Maybe', 'Riley', 'Octo']), ['Riley', 'Maybe']);
  assert.deepEqual(walk.namedProjects('Octopus and Rileys are not titles.', ['Octo', 'Riley']), [], 'whole words only');
  assert.deepEqual(walk.namedProjects('', ['Maybe']), []);
}

// 5. A line for someone else is reported to the route.
{
  let ignored = false;
  const { tool } = make({ notForMe: () => { ignored = true; } });
  await run(tool, 'not_for_me', { who: 'Campos' });
  assert.equal(ignored, true);
}

// 6. A chat reply's buttons: follow-up questions, and pages offered as buttons that move nothing until pressed (#221 lost them).
{
  const { tool, actions } = make({ voice: false });
  const r = await run(tool, 'suggest_followups', {
    questions: ['What is it built with?', 'Is there a demo?'],
    pages: [{ path: '/#work', label: 'See the work' }, { path: '/no-such-page', label: 'Nowhere' }],
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.left_out, ['/no-such-page'], 'a page that is not on the site is left out, and the model is told');
  assert.deepEqual(actions.filter((a) => a.kind === 'ask').map((a) => a.text), ['What is it built with?', 'Is there a demo?']);
  const pages = actions.filter((a) => a.kind === 'navigate');
  assert.deepEqual(pages.map((a) => a.path), ['/#work'], 'only the real page becomes a button');
  assert.equal(pages[0].go, undefined, 'a page button does not move the page');
  const again = await run(tool, 'suggest_followups', { questions: ['Anything else?'] });
  assert.equal(again.ok, false, 'one set of buttons per reply');
  assert.equal(actions.filter((a) => a.kind === 'ask').length, 2, 'a second call adds no buttons');
}

// 7. A message to Pujan: posted to the Apps Script with the token, through its redirect; unset or failing, a mailto link instead.
{
  const { createServer } = await import('node:http');
  const got = [];
  const server = createServer((req, res) => {
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        got.push(JSON.parse(body));
        // Apps Script answers a POST with a 302 to where the result is read.
        res.writeHead(302, { location: '/result' }).end();
      });
    } else res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: got.at(-1)?.token === 'test-token' }));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const msg = { name: 'Ada', email: 'ada@example.com', message: 'Hi Pujan, can we talk about voice agents?' };

  delete process.env.CONTACT_MAIL_URL;
  let { tool, actions } = make({ voice: false });
  let r = await run(tool, 'send_message', msg);
  assert.equal(r.ok, false, 'not set up: nothing is claimed as sent');
  assert.ok(actions.some((a) => a.kind === 'link' && a.url.startsWith('mailto:')), 'not set up: an email link instead');

  process.env.CONTACT_MAIL_URL = `http://127.0.0.1:${server.address().port}/exec`;
  process.env.CONTACT_MAIL_TOKEN = 'test-token';
  // No read-back in my last reply (or it named something else): nothing is sent, whatever the model says.
  ({ tool } = make({ voice: false }));
  r = await run(tool, 'send_message', msg);
  assert.equal(r.ok, false, 'no read-back: not sent');
  ({ tool } = make({ voice: false, lastReply: 'From Ada at ada@example.com: "Hi Pujan, can we talk about agents?" Send it?' }));
  assert.equal((await run(tool, 'send_message', msg)).ok, false, 'a different message was read back: not sent');
  assert.equal(got.length, 0);

  const readBack = 'Here it is, from Ada at ADA@example.com: \u201cHi Pujan, can we\n talk about voice agents?\u201d Shall I send it?';
  ({ tool } = make({ voice: false, page: { path: '/contact' }, lastReply: readBack }));
  r = await run(tool, 'send_message', msg);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(got.at(-1), { token: 'test-token', ...msg, page: '/contact' });
  assert.equal((await run(tool, 'send_message', msg)).ok, false, 'one message per reply');
  assert.equal(got.length, 1);

  process.env.CONTACT_MAIL_TOKEN = 'wrong';
  ({ tool, actions } = make({ voice: false, lastReply: readBack }));
  r = await run(tool, 'send_message', msg);
  assert.equal(r.ok, false, 'a refused token is a failure, not a sent message');
  assert.ok(actions.some((a) => a.kind === 'link'));
  server.close();
}

assert.equal(state.sayEmail('a.b_c@gmail.com'), 'A, dot, B, underscore, C, at gmail dot com');

// 9. Songs (TASK-DB-0160): asked first, the same ask is the same song, and nothing starts without the song maker.
{
  const songs = await import(new URL('./backend/lib/copilot/songs.js', root).href);
  assert.equal(tools.askedForStyle('What kind of song do you want, jazz or synth-pop?'), true);
  assert.equal(tools.askedForStyle('Here is a joke about transformers.'), false, 'no question about a song, so no song yet');
  assert.equal(tools.askedForStyle('Want to hear more about Precedent?'), false);
  const a = { style: 'Lo-fi Jazz', about: 'a moon that answers questions' };
  assert.equal(songs.songKey(a), songs.songKey({ style: 'lo-fi   jazz', about: 'A moon that answers questions!' }), 'spacing and case do not make a new song');
  assert.notEqual(songs.songKey(a), songs.songKey({ ...a, instrumental: true }));
  assert.match(songs.songPrompt(a), /No real people's names/);
  delete process.env.MUSIC_URL;
  let { tool, actions } = make({ voice: false, lastReply: 'What kind of song, and what about?', songs: { session: 's', exempt: false } });
  let r = await run(tool, 'make_song', a);
  assert.equal(r.ok, false, 'no song maker configured, no song');
  assert.equal(actions.length, 0);
  process.env.MUSIC_URL = 'http://127.0.0.1:9';
  process.env.OCTO_WORKSPACE_ID ||= 'w';
  process.env.OCTO_API_KEY ||= 'k';
  ({ tool, actions } = make({ voice: false, lastReply: 'Sure, here is a riddle.', songs: { session: 's', exempt: false } }));
  r = await run(tool, 'make_song', a);
  assert.equal(r.ok, false, 'the style was not asked yet');
  assert.match(r.note, /Ask them first/);
  assert.equal(actions.length, 0);
  delete process.env.MUSIC_URL;
}
console.log('copilot tools: booking steps, list stepping, tour, not_for_me, chat buttons, send_message, songs');

// Exercise the same public feed and actions as the visitor, without a network or workspace key.
{
  const feed = await import('../backend/lib/commandCenter/projectPosts.js');
  const knowledge = await import('../backend/lib/copilot/knowledge.js');
  const savedFetch = globalThis.fetch;
  const oldEnv = process.env;
  process.env = { ...oldEnv, COMMAND_CENTER_API_URL: 'https://journal.test', COMMAND_CENTER_PROJECTS: 'design-bakery', COMMAND_CENTER_API_KEY: '' };
  const posts = [
    { id: '1', slug: 'night-map', kind: 'event', title: 'GISMO Nightmap Hackathon', summary: 'We mapped the late train.', date: '2026-12-10' },
    { id: '2', slug: 'new-engine', kind: 'news', title: 'New engine', summary: 'The engine is ready.', date: '2026-12-09' },
    { id: '3', slug: 'second-event', kind: 'event', title: 'Mapping meetup', body: 'A workshop on subway mapping.', date: '2026-12-08' },
    { id: '4', slug: 'hidden', kind: 'goal', title: 'Nightmap goal' },
  ];
  globalThis.fetch = async (url) => String(url) === 'https://journal.test/api/sites/design-bakery/posts'
    ? Response.json({ posts }) : Response.error();
  feed.clearProjectPostsCache();
  try {
    const path = '/journal/design-bakery/night-map';
    assert.equal((await knowledge.loadJournal()).length, 3);
    assert.match(await knowledge.journalContext('Show the Gizmo hackathon'), /night-map/);
    assert.equal(await knowledge.journalContext('What is the Journal?'), '');
    assert.match(await knowledge.siteBrief(), /Journal/);
    for (const voice of [false, true]) {
      const { tool, actions } = make({ voice, page: { path: '/about' } });
      assert.equal((await run(tool, 'summarize_page')).ok, true);
      const news = make({ voice, page: { path: '/journal?tab=news' } });
      assert.equal((await run(news.tool, 'summarize_page')).passages[0].heading, 'New engine');
      await run(news.tool, 'step_list', { direction: 'next' });
      assert.equal(news.actions.at(-1).path, '/journal/design-bakery/new-engine');
      assert.equal((await run(tool, 'search_site', { query: 'Gizmo' }))[0].ref, path);
      const hits = await run(tool, 'search_site', { query: 'Nightmap' });
      assert.ok(hits.some((hit) => hit.ref === path && hit.summary.includes('late train')));
      assert.ok(!hits.some((hit) => hit.ref.endsWith('/hidden')));
      assert.equal((await run(tool, 'navigate', { path, label: 'Nightmap' })).ok, true);
      assert.equal(actions.at(-1).path, path);
      const event = make({ voice, page: { path } });
      const summary = await run(event.tool, 'summarize_page');
      assert.equal(summary.ok, true);
      assert.match(JSON.stringify(summary), /late train/);
      assert.equal((await run(event.tool, 'step_list', { direction: 'next' })).ok, true);
      assert.equal(event.actions.at(-1).path, '/journal/design-bakery/second-event');
      for (const slug of ['hidden', 'unpublished']) {
        const invalid = '/journal/design-bakery/' + slug;
        assert.equal((await run(tool, 'navigate', { path: invalid, label: 'Unknown' })).ok, false);
      }
    }
  } finally {
    globalThis.fetch = savedFetch;
    process.env = oldEnv;
    feed.clearProjectPostsCache();
  }
}
