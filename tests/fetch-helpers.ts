import { vi } from 'vitest';
/**
 * A server that never answers: the request ends only when the page aborts
 * it, as `fetch` rejects then.
 */
export const silentServer = (_url: unknown, init: RequestInit) =>
  new Promise<never>((_, reject) =>
    init.signal!.addEventListener('abort', () =>
      reject(new DOMException('Aborted', 'AbortError')),
    ),
  );
/** A server that answers `body` after `ms` of (fake) time. */
export const slowServer =
  (body: unknown, ms = 20_000) =>
  () =>
    new Promise<Response>((resolve) =>
      setTimeout(() => resolve(new Response(JSON.stringify(body))), ms),
    );
/**
 * Lets fake time pass, past the routing queue's spacing, until `fetch` has
 * been called `count` times.
 */
export async function untilRequested(
  fetch: ReturnType<typeof vi.fn>,
  count = 1,
) {
  for (let ms = 0; fetch.mock.calls.length < count && ms < 60_000; ms += 100)
    await vi.advanceTimersByTimeAsync(100);
}
