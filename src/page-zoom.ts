/**
 * Page zoom on the planner (#131): only the map zooms. `touch-action` in
 * `style.css` blocks the page's pinch, but iOS Safari still zooms the page
 * from some gestures, and Safari keeps that zoom across a reload, while the
 * same `touch-action` then blocks the pinch back out: the page stayed
 * zoomed, the panel cut off and a blank band beside it. Safari's own
 * `gesturestart` (MapLibre reads touch events, never these) is cancelled
 * while the page is at its normal scale, and a page already zoomed takes
 * back its pinch (`page-zoomed`), so it can always be pinched back out.
 */
const ZOOMED = 1.01;

export function keepPageScale(): void {
  const viewport = window.visualViewport;
  const zoomed = () => (viewport?.scale ?? 1) > ZOOMED;
  const mark = () => document.body.classList.toggle('page-zoomed', zoomed());
  mark();
  viewport?.addEventListener('resize', mark);
  document.addEventListener(
    'gesturestart',
    (event) => {
      if (!zoomed()) event.preventDefault();
    },
    { passive: false },
  );
}
