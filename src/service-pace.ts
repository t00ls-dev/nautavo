// The worldwide pace of the site's proxies (AGENTS.md, Network behavior and
// privacy): one Durable Object instance per service (`PACES`), with SQLite
// storage (the only kind on the Workers Free plan), hands out start times at
// least PACE_MS apart to every Worker in the world. It keeps only the next
// free start.
// Runtime imports keep their extension: vite.config.ts loads this file.
import type { DurableObjectState } from '@cloudflare/workers-types/index.ts';

/** Nominatim and the public routing servers allow one request a second for a
 * whole application; the extra tenth covers the time from the Durable Object
 * to the request. */
export const PACE_MS = 1100;
/** The longest a request waits for its start before it is refused. */
export const PACE_WAIT_MS = 5000;
/** The name of each service's instance: one per host the proxies ask. The
 * first was named before the routing proxy and keeps its stored start. */
export const PACES = {
  nominatim: 'nominatim',
  osrm: 'router.project-osrm.org',
  valhalla: 'valhalla1.openstreetmap.de',
} as const;
export type PacedService = keyof typeof PACES;

/** A start in `wait` ms, or a refusal to try again in `retryAfter` s. */
export type Slot = { wait: number } | { retryAfter: number };

/**
 * The slot of a request at `now` when the next free start is `next`, and the
 * next free start after it (unchanged when the request is refused).
 */
export function reserve(
  next: number,
  now: number,
): { slot: Slot; next: number } {
  const start = Math.max(next, now);
  const wait = start - now;
  if (wait > PACE_WAIT_MS)
    return { slot: { retryAfter: Math.ceil(wait / 1000) }, next };
  return { slot: { wait }, next: start + PACE_MS };
}

const KEY = 'next';

/** The Durable Object: each request reserves one start of its instance. */
export class ServicePace {
  private next = 0;
  constructor(private state: DurableObjectState) {
    // A restart (a deploy) resumes from the stored start, so no two starts
    // come closer than PACE_MS across it.
    void state.blockConcurrencyWhile(async () => {
      this.next = (await state.storage.get<number>(KEY)) ?? 0;
    });
  }
  fetch(): Response {
    const { slot, next } = reserve(this.next, Date.now());
    if (next !== this.next) {
      this.next = next;
      // Not awaited: the output gate holds the answer until it is stored.
      void this.state.storage.put(KEY, next);
    }
    return Response.json(slot);
  }
}
