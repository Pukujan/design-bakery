/**
 * What the screen shows while a call speaks (TASK-DB-0167): the moon's bubble follows the sentence being said and opens below
 * the moon near the top, a list answer scrolls to the card it names, and a filler's bubble shows only the words already heard.
 * Pure functions, read straight from the source by Node's type stripping.
 */
import assert from 'node:assert/strict';

const follow = await import(new URL('../frontend/src/app/modules/copilot/speechFollow.ts', import.meta.url).href);
const hold = await import(new URL('../frontend/src/app/modules/copilot/holdAudio.ts', import.meta.url).href);
const { isGoAhead } = await import(new URL('../frontend/src/app/modules/copilot/goAhead.ts', import.meta.url).href);

// 1. The bubble shows the sentence being said, and ends on the reply's last one (the question was never shown before).
{
  const reply = "Maybe is the one to try first. It's a voice helper that goes through a form with you line by line. Want me to open it?";
  assert.equal(follow.spokenSentence(reply, 0), 'Maybe is the one to try first.');
  assert.match(follow.spokenSentence(reply, 4000), /^It's a voice helper/);
  assert.equal(follow.spokenSentence(reply, 60_000), 'Want me to open it?', 'past the end it stays on the last sentence');
  assert.ok(follow.spokenSentence('word '.repeat(80), 0).length <= follow.BUBBLE_MAX, 'a very long sentence is cut short');
  assert.ok(follow.spokenSentence('word '.repeat(80), 0).endsWith('…'));
  assert.equal(follow.spokenSentence('', 1000), '');
  assert.ok(follow.spokenFor(reply) > (reply.length / 14) * 1000, 'the bubble holds a beat past the estimated end');
}

// 2. Near the top the bubble opens below the moon; lower down, above it.
{
  assert.equal(follow.bubbleBelow(66, 60), true, 'moon parked at the top-left with a three-line bubble (0:26 of the recording)');
  assert.equal(follow.bubbleBelow(400, 60), false);
}

// 3. A list answer goes to the card it names first, whole words with their own capitals.
{
  const cards = [{ title: 'Maybe' }, { title: 'Riley' }, { title: 'Agent Custom Setup' }];
  assert.equal(follow.namedCard("Here's the projects section. Maybe is a good place to start.", cards), 0);
  assert.equal(follow.namedCard('Riley answers the phone; Agent Custom Setup runs teams.', cards), 1, 'the first one named');
  assert.equal(follow.namedCard('Nothing named here, maybe later.', cards), -1, 'a lower-case word is not the title');
  assert.equal(follow.namedCard('Rileys', cards), -1);
}

// 4. A filler's bubble shows only the beats heard so far, so it matches the voice when the clip stops at a pause.
{
  const line = { text: 'Hmmmmm... Right. Let me think about that...', pauses: [1.65, 3.47], beats: ['Hmmm...', 'Right.', 'Let me think about that...'] };
  assert.equal(hold.beatsHeard(line, 0), 'Hmmm...');
  assert.equal(hold.beatsHeard(line, 2), 'Hmmm... Right.');
  assert.equal(hold.beatsHeard(line, 4), 'Hmmm... Right. Let me think about that...');
  assert.equal(hold.beatsHeard({ text: 'No beats.' }, 3), 'No beats.', 'a line without beats shows whole');
}

// 5. A plain go-ahead gets the brisk filler; a question does not.
{
  for (const line of ['Sure.', 'Yes please', 'Okay, do it.', 'yeah']) assert.equal(isGoAhead(line), true, line);
  for (const line of ['Sure, but what is Riley?', 'Tell me about Maybe', 'Sure sure sure sure sure']) assert.equal(isGoAhead(line), false, line);
}

console.log('copilot follow: bubble sentence, bubble side, named card, filler beats, go-ahead');

assert.equal(follow.livePhrase('One sentence. The next'), 'The next');
assert.equal(follow.livePhrase('First. Still speaking.'), 'Still speaking.');
assert.equal(follow.livePhrase('We are'), 'We are');
assert.ok(follow.livePhrase('word '.repeat(80)).length < 90);
