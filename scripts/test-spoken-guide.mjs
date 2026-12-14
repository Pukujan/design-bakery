import assert from 'node:assert/strict';
import { matchSpokenTarget, usefulSpokenWords } from '../frontend/src/app/modules/copilot/spokenGuideMatch.ts';

const target = (id, text, tag = 'p') => {
  const element = { matches: (selector) => selector.split(', ').includes(tag) };
  return { id, text, element, words: usefulSpokenWords(text), order: 0 };
};

const netsHeading = target('heading', 'Safety Nets', 'h2');
const passage = target('passage', 'When a safety net catches a worker after a fall, the employer reports the incident to the state agency.');
const figure = target('figure', 'A three rung ladder and a worker tied to a red safety line');
const candidates = [netsHeading, passage, figure];

assert.equal(matchSpokenTarget('The Safety Nets section starts here.', candidates), netsHeading);
assert.equal(
  matchSpokenTarget('When the safety net catches a worker after a fall, the employer must report the incident.', candidates),
  passage,
);
assert.equal(matchSpokenTarget('This section discusses safety.', candidates), null, 'one broad matching word does not scroll');
assert.equal(matchSpokenTarget('When a safety net catches a worker after a fall, the employer reports the incident to the state agency.', candidates, new Set(['passage'])), null, 'the same passage is not revisited');
assert.equal(matchSpokenTarget('The ladder and worker are tied to a red safety line.', candidates), figure);
console.log('Spoken guide checks passed.');
