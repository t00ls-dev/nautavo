/** The buttons a press of one goes with: the map's zoom, whose two add up. */
const setOf = (button: Element) => button.closest('.map-zoom') ?? button;

/**
 * Keeps the last press on a button whose code is still to come, for when it is
 * there: `find` gives the button of what was pressed, if it is one of them.
 * Only the last thing done counts: another press, a choice or text in a field,
 * Escape and the focus taken elsewhere leave it behind, so nothing is done
 * late, after something else. The presses of the zoom are a level each, and all
 * of them are kept. Returns what gives the buttons to press and listens no more.
 */
export function lastPress(
  find: (pressed: Element) => HTMLElement | null,
): () => HTMLElement[] {
  let last: HTMLElement[] = [];
  const leave = () => (last = []);
  const heard = new AbortController();
  const on = { capture: true, signal: heard.signal };
  addEventListener(
    'click',
    ({ target }) => {
      const button = target instanceof Element ? find(target) : null;
      if (!button) return void leave();
      const set = setOf(button);
      const adds = set !== button && last.length && setOf(last[0]) === set;
      last = adds ? [...last, button] : [button];
    },
    on,
  );
  addEventListener('input', leave, on);
  addEventListener('keydown', ({ key }) => key === 'Escape' && leave(), on);
  addEventListener(
    'focusin',
    ({ target }) => {
      if (last.length && !setOf(last[0]).contains(target as Node)) leave();
    },
    on,
  );
  return () => {
    heard.abort();
    return last;
  };
}
