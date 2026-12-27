/**
 * Keeps the last press on a control whose code is still to come, for when it
 * is there: `find` gives the control of what was pressed, if it is one of
 * them. Only the last thing done counts: another press, a choice or text in a
 * field and Escape leave it behind, so nothing is done late, after something
 * else. Returns what gives the control and listens no more.
 */
export function lastPress<T extends object>(
  find: (pressed: Element) => T | null,
): () => T | null {
  let last: T | null = null;
  const heard = new AbortController();
  const on = { capture: true, signal: heard.signal };
  addEventListener(
    'click',
    ({ target }) => (last = target instanceof Element ? find(target) : null),
    on,
  );
  addEventListener('input', () => (last = null), on);
  addEventListener(
    'keydown',
    ({ key }) => key === 'Escape' && (last = null),
    on,
  );
  return () => {
    heard.abort();
    return last;
  };
}
