// Wakes the voice worker on the VPS through the shared Sablier instance, matching
// copilot's demo/live-site/sablier.ts. Sablier stops the worker after 10 idle minutes;
// without SABLIER_URL or SABLIER_AGENT (local runs, tests) nothing is called and the
// worker counts as ready.

// At most one start-without-waiting a minute, however many pages load.
const POKE_EVERY_MS = 60_000;
// A worker seen ready this recently is still up: its idle clock runs for 10 minutes.
const READY_FOR_MS = 30_000;

type Deps = { url?: string; name?: string; fetch?: typeof fetch; now?: () => number };

export function createWaker({
  url = process.env.SABLIER_URL ?? '',
  name = process.env.SABLIER_AGENT ?? '',
  fetch: get = fetch,
  now = Date.now,
}: Deps = {}) {
  const base = name ? url.replace(/\/$/, '') : '';
  const names = `names=${encodeURIComponent(name)}`;
  let poked = -Infinity;
  let seen = -Infinity;
  let waiting: Promise<boolean> | null = null;
  return {
    // Starts the worker if it sleeps, without waiting. Never throws.
    poke(): void {
      if (!base || now() - poked < POKE_EVERY_MS) return;
      poked = now();
      void get(`${base}/api/strategies/poke?${names}`, { signal: AbortSignal.timeout(5000) }).catch(() => undefined);
    },
    // Starts the worker if it sleeps and waits until its health check reports it registered
    // with LiveKit, up to timeoutS.
    ready(timeoutS: number): Promise<boolean> {
      if (!base || now() - seen < READY_FOR_MS) return Promise.resolve(true);
      waiting ??= get(`${base}/api/strategies/blocking?${names}&timeout=${timeoutS}s`, {
        signal: AbortSignal.timeout((timeoutS + 5) * 1000),
      })
        .then(res => {
          if (res.ok) seen = now();
          return res.ok;
        }, () => false)
        .finally(() => { waiting = null; });
      return waiting;
    },
  };
}
