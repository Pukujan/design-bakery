/**
 * Sablier voice-worker waker (src/copilot/sablier.ts).
 * Run from backend/: node --import tsx --test test/sablier.test.ts
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWaker } from '../src/copilot/sablier.ts';

test('without SABLIER_URL or SABLIER_AGENT, poke is a no-op and ready returns true', async () => {
  const calls: string[] = [];
  const fakeFetch = (async (url: string | URL | Request) => {
    calls.push(String(url));
    return new Response('', { status: 200 });
  }) as typeof fetch;

  const waker = createWaker({ url: '', name: 'design-bakery-voice', fetch: fakeFetch });
  waker.poke();
  assert.equal(await waker.ready(35), true);
  assert.deepEqual(calls, []);

  const unnamed = createWaker({ url: 'http://sablier:10000', name: '', fetch: fakeFetch });
  unnamed.poke();
  assert.equal(await unnamed.ready(35), true);
  assert.deepEqual(calls, []);
});

test('poke debounces calls within 60 seconds and swallows fetch errors', async () => {
  let t = 1_000_000;
  const calls: string[] = [];
  const fakeFetch = (async (url: string | URL | Request) => {
    calls.push(String(url));
    throw new Error('network down');
  }) as typeof fetch;

  const waker = createWaker({
    url: 'http://sablier:10000/',
    name: 'design-bakery-voice',
    fetch: fakeFetch,
    now: () => t,
  });

  waker.poke();
  waker.poke();
  t += 30_000;
  waker.poke();
  assert.equal(calls.length, 1);
  assert.equal(calls[0], 'http://sablier:10000/api/strategies/poke?names=design-bakery-voice');

  t += 31_000;
  waker.poke();
  assert.equal(calls.length, 2);
});

test('ready deduplicates concurrent requests and caches success for 30 seconds', async () => {
  let t = 1_000_000;
  let calls = 0;
  let resolveFetch!: (res: Response) => void;
  const fakeFetch = ((url: string | URL | Request) => {
    calls += 1;
    assert.equal(
      String(url),
      'http://sablier:10000/api/strategies/blocking?names=design-bakery-voice&timeout=35s',
    );
    return new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
  }) as typeof fetch;

  const waker = createWaker({
    url: 'http://sablier:10000',
    name: 'design-bakery-voice',
    fetch: fakeFetch,
    now: () => t,
  });

  const p1 = waker.ready(35);
  const p2 = waker.ready(35);
  assert.equal(calls, 1);
  resolveFetch(new Response('ok', { status: 200 }));
  assert.deepEqual(await Promise.all([p1, p2]), [true, true]);

  t += 15_000;
  assert.equal(await waker.ready(35), true);
  assert.equal(calls, 1);

  t += 20_000;
  const p3 = waker.ready(35);
  assert.equal(calls, 2);
  resolveFetch(new Response('timeout', { status: 504 }));
  assert.equal(await p3, false);
});
