import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { afterShown } from '../src/shown-time';

/** The page goes out of view, or comes back. */
function show(shown: boolean) {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(!shown);
  document.dispatchEvent(new Event('visibilitychange'));
}
beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('the time stops while the page is hidden, as often as it is, and never starts again', () => {
  const done = vi.fn();
  afterShown(8000, done);
  for (const shown of [3000, 2000, 1000]) {
    vi.advanceTimersByTime(shown);
    show(false);
    // Told twice, as when a hidden page is also put away.
    show(false);
    vi.advanceTimersByTime(60_000);
    show(true);
    show(true);
  }
  vi.advanceTimersByTime(1999);
  expect(done).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(done).toHaveBeenCalledTimes(1);
  show(false);
  show(true);
  vi.advanceTimersByTime(60_000);
  expect(done).toHaveBeenCalledTimes(1);
});

test('a wait that begins with the page hidden has all its time once it shows', () => {
  const done = vi.fn();
  show(false);
  afterShown(8000, done);
  vi.advanceTimersByTime(60_000);
  show(true);
  vi.advanceTimersByTime(7999);
  expect(done).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(done).toHaveBeenCalledTimes(1);
});

test('a wait ended before its time does nothing, shown or hidden, and follows the page no more', () => {
  const done = vi.fn();
  const added = vi.spyOn(document, 'addEventListener');
  const removed = vi.spyOn(document, 'removeEventListener');
  afterShown(8000, done)();
  const end = afterShown(8000, done);
  show(false);
  end();
  show(true);
  vi.advanceTimersByTime(60_000);
  expect(done).not.toHaveBeenCalled();
  expect(removed.mock.calls).toEqual(added.mock.calls);
  expect(added).toHaveBeenCalledTimes(2);
});
