/**
 * The copilot's streaming text filter (backend/src/copilot/textFilter.ts).
 *
 * The cases come from real turns in Phoenix, not invented ones: the "give me a tour"
 * answer that leaked ~1,400 characters of reasoning followed by `</think>` and a repeat
 * of its own last paragraph, and the "let me pull up the blog page for you" line before
 * a tool call.
 *
 * Runs against the compiled backend (pnpm --dir backend run build).
 */
import assert from 'node:assert/strict';

const root = new URL('..', import.meta.url);

let createTextFilter;
try {
  ({ createTextFilter } = await import(new URL('./backend/lib/copilot/textFilter.js', root).href));
} catch {
  throw new Error('copilot stream filter: build the backend first (pnpm --dir backend run build)');
}

/** Collects what a visitor would see, applying `replace` the way the store does. */
function harness() {
  const events = [];
  let text = '';
  const send = (chunk, replace) => {
    events.push({ chunk, replace: Boolean(replace) });
    text = replace ? chunk : text + chunk;
  };
  return { events, send, get text() { return text; } };
}

const CHUNK = 12;
const feed = (filter, text) => {
  for (let i = 0; i < text.length; i += CHUNK) filter.push(text.slice(i, i + CHUNK));
};

// 1. A leaked reasoning block, exactly as the tour turn arrived: thinking, `</think>`,
//    then the real answer (which repeats the last paragraph of the thinking).
const thinking = `Sure, let me walk you through it.

This is the short version: Pujan builds AI agents that improve through data, testing, and human feedback.

Here's the work history. The most recent roles are at The Fitzgerald Law Firm.

That's the lay of the land. Want me to dig into any of these?`;
const answer = 'That is the lay of the land. Want me to dig into a project, a paper, or an area of his work?';
{
  const seen = harness();
  const filter = createTextFilter(seen.send);
  feed(filter, `${thinking}</think>\n\n${answer}`);
  const final = filter.flush();
  assert.equal(final, answer, 'the reasoning before </think> must not reach the visitor');
  assert.equal(seen.text, answer, 'the client must end up showing the answer only');
}

// 2. The same leak when it closes late, after the hold has already released text: the
//    client has to be told to replace what it showed.
{
  const seen = harness();
  const filter = createTextFilter(seen.send, 50);
  feed(filter, thinking);
  const leaked = seen.text;
  assert.ok(leaked.length > 0, 'long text streams before the closing tag arrives');
  feed(filter, `</think>\n\n${answer}`);
  const final = filter.flush();
  assert.equal(final, answer);
  assert.equal(seen.text, answer, 'the replace event must leave the answer alone on screen');
  assert.ok(seen.events.some((event) => event.replace), 'a late think block must send a replace');
}

// 3. A short, clean answer is held and then shown once, with no replace churn.
{
  const seen = harness();
  const filter = createTextFilter(seen.send);
  feed(filter, answer);
  assert.equal(seen.text, '', 'a short answer is held until the turn ends');
  assert.equal(filter.flush(), answer);
  assert.equal(seen.text, answer);
  assert.ok(seen.events.every((event) => !event.replace), 'nothing to retract in a clean answer');
}

// 5. An opening tag with no close yet shows nothing at all.
{
  const seen = harness();
  const filter = createTextFilter(seen.send, 50);
  feed(filter, '<think>weighing whether this needs a tool call, and which one');
  assert.equal(seen.text, '', 'text inside an unclosed think block is not answer text');
  feed(filter, '</think>Yes, the Cortex project covers OCR.');
  assert.equal(filter.flush(), 'Yes, the Cortex project covers OCR.');
}

// 6. Text after a tool call starts a new paragraph rather than running into the sentence
//    that preceded the call.
{
  const seen = harness();
  const filter = createTextFilter(seen.send, 10);
  feed(filter, 'Two things stand out.');
  filter.toolCall();
  filter.toolResult();
  feed(filter, 'The first is the eval harness.');
  assert.equal(filter.flush(), 'Two things stand out.\n\nThe first is the eval harness.');
}

// 7. A line before a tool call that narrates the work is dropped; a plain "let me open it" stays (the 2026-11-08 call).
{
  const seen = harness();
  const filter = createTextFilter(seen.send, 10);
  feed(filter, 'The visitor says "give me one more" on the blog list, and "next" means step_list. I\u2019ll step to the next post.');
  filter.toolCall();
  filter.toolResult();
  feed(filter, 'Here is the next one: the Hades SEO study log.');
  assert.equal(filter.flush(), 'Here is the next one: the Hades SEO study log.');
  assert.equal(seen.text, 'Here is the next one: the Hades SEO study log.', 'the page ends up without the narration');
}
{
  const seen = harness();
  const filter = createTextFilter(seen.send, 10);
  feed(filter, 'Let me open the research page for you.');
  filter.toolCall();
  filter.toolResult();
  feed(filter, 'One to start with is the AI judges paper.');
  assert.equal(filter.flush(), 'Let me open the research page for you.\n\nOne to start with is the AI judges paper.');
}
// 8. A summary announced before summarize_page runs is dropped: the summary itself is what is said (the 2026-11-27 call).
{
  const seen = harness();
  const filter = createTextFilter(seen.send, 10);
  feed(filter, 'Ah. I’ll summarize the maybe page for you now.');
  filter.toolCall();
  filter.toolResult();
  feed(filter, 'Maybe reads hard paperwork out loud with you.');
  assert.equal(filter.flush(), 'Maybe reads hard paperwork out loud with you.');
}

console.log('copilot stream filter: 8 cases (leaked reasoning, late close, hold, open block, paragraph break, narration dropped, plain preamble kept, summary preamble dropped)');
