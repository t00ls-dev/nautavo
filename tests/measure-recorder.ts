import type { Page } from '@playwright/test';

// What runs in every page of the measured visits (measure.ts).

/** What a person waits for: the first frame in which each selector matches. */
export type Moments = Record<string, string>;
/**
 * Types a place's name in the first field, opens Saved, or drags the map: what
 * shows that the page answers, which a selector of it alone does not.
 */
export type Deed = 'types' | 'opens Saved' | 'drags the map';

/**
 * Notes in every page, as they come, its moments and what delays them: the
 * first text (`text`), the largest thing in view (`largest`), the map's first
 * drawing (`map`) and each of `moments`, in milliseconds from the press that
 * led to the page or from its start, and for how long it could not have
 * answered (`blocked`: of each task, what is over 50 ms).
 *
 * And does what a person would (`does`), once and as soon as the page shows
 * what it takes: the text typed is never typed again, so a page that lost it
 * would show nothing for it, and the map has moved (`data-moved`) only once
 * the route's marks are where the finger, or the mouse, has taken them.
 */
export const recorder = ({
  moments,
  does,
}: {
  moments: Moments;
  does?: Deed;
}) => {
  const from = Number(window.name || performance.timeOrigin);
  const now = (at = performance.now()) => performance.timeOrigin + at - from;
  const seen: Record<string, number> = { blocked: 0 };
  Object.assign(window, { seen });
  const watch = (type: string, note: (entry: PerformanceEntry) => void) =>
    new PerformanceObserver((list) => list.getEntries().forEach(note)).observe({
      type,
      buffered: true,
    });
  watch('paint', ({ name, startTime }) => {
    if (name === 'first-contentful-paint') seen.text = now(startTime);
  });
  watch('largest-contentful-paint', ({ startTime }) => {
    seen.largest = now(startTime);
  });
  watch('longtask', ({ duration }) => {
    seen.blocked += duration - 50;
  });
  for (const name of ['drawArrays', 'drawElements'] as const) {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with this
    const draw = WebGL2RenderingContext.prototype[name] as (
      ...a: unknown[]
    ) => void;
    WebGL2RenderingContext.prototype[name] = function (
      this: WebGL2RenderingContext,
      ...rest: unknown[]
    ) {
      seen.map ??= now();
      draw.apply(this, rest);
    };
  }
  const types = () => {
    const field = document.querySelector<HTMLInputElement>('#location-0');
    if (!seen.text || !field?.checkVisibility({ visibilityProperty: true }))
      return false;
    if (field.disabled) return false;
    field.focus();
    // As the keyboard does, with the browser's own events.
    document.execCommand('insertText', false, 'Made-up light');
    return true;
  };
  const opensSaved = () => {
    if (!('usable' in seen)) return false;
    document.querySelector<HTMLElement>('#nav-saved')!.click();
    return true;
  };
  /** One drag, begun with the map's first drawing and never let go. */
  let finger: { x: number; from: number[] } | undefined;
  const drags = () => {
    const canvas = document.querySelector('.maplibregl-canvas');
    const marks = [
      ...document.querySelectorAll('.maplibregl-marker.route-marker'),
    ].map((mark) => mark.getBoundingClientRect().x);
    if (!canvas || !('map' in seen) || !marks.length) return false;
    const START = 60;
    const touch = matchMedia('(pointer: coarse)').matches;
    const send = (type: 'start' | 'move', clientX: number) => {
      const at = { clientX, clientY: 200 };
      if (!touch)
        return (type === 'start' ? canvas : document).dispatchEvent(
          new MouseEvent(type === 'start' ? 'mousedown' : 'mousemove', {
            ...at,
            bubbles: true,
            cancelable: true,
            view: window,
            buttons: 1,
          }),
        );
      const touches = [new Touch({ identifier: 1, target: canvas, ...at })];
      return canvas.dispatchEvent(
        new TouchEvent(`touch${type}`, {
          touches,
          targetTouches: touches,
          changedTouches: touches,
          bubbles: true,
          cancelable: true,
        }),
      );
    };
    if (!finger || finger.from.length !== marks.length) {
      finger = { x: finger?.x ?? START, from: marks };
      if (finger.x === START) send('start', START);
    }
    const gone = marks.map((x, i) => x - finger!.from[i]);
    const [first] = gone;
    if (
      first >= 8 &&
      first <= finger.x - START &&
      gone.every((by) => Math.abs(by - first) < 1)
    ) {
      document.documentElement.dataset.moved = '';
      return true;
    }
    // A route that has just come is shown whole: from there the drag goes on.
    if (first < 0 || first > finger.x - START) finger.from = marks;
    send('move', (finger.x += 4));
    return false;
  };
  let done = !does;
  const look = () => {
    done ||= {
      types,
      'opens Saved': opensSaved,
      'drags the map': drags,
    }[does!]();
    const left = Object.entries(moments).filter(([name]) => !(name in seen));
    for (const [name, selector] of left)
      if (document.querySelector(selector)) seen[name] = now();
    if (left.length) requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  // The one thing of a page the next one can read.
  addEventListener(
    'click',
    ({ timeStamp }) => {
      window.name = String(performance.timeOrigin + timeStamp);
    },
    { capture: true },
  );
};
/**
 * What the page's recorder noted, and when the last of the app's own files was
 * there (`parts`), from when all it does works without a connection. The
 * analytics are not of them.
 */
export const seenIn = (page: Page) =>
  page.evaluate(() => {
    const { seen } = window as unknown as { seen: Record<string, number> };
    const from = Number(window.name || performance.timeOrigin);
    const parts = performance
      .getEntriesByType('resource')
      .filter(({ name }) => /\/assets\/(?!.*module\.slim).*\.js$/.test(name))
      .map((file) => (file as PerformanceResourceTiming).responseEnd);
    return {
      ...seen,
      parts: performance.timeOrigin + Math.max(...parts, 0) - from,
    };
  });
