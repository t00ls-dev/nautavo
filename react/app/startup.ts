import { whenIdle } from '../../src/dom';
import { loadMapLibre } from '../../src/maplibre-loader';
import { webglSupported } from '../../src/webgl';

// The page's start in stages, for main.tsx, which says what each one runs:
//
// 1. The interface. React takes the page's HTML over, and it answers.
// 2. The map, once that is painted.
// 3. All else the first screen does without, so an area, a language or a file
//    is ready before it is asked for: what is large as the page is idle.
//
// Files do not wait for their stage. The page asks for those of the map and
// of the parts while the app's own come (react/html/first.ts), and so leaves
// the connection neither shared before that nor idle after it. A stage says
// only when what came may run.

let show: () => void;
/** Resolves once the interface React took over is painted. */
export const taken = new Promise<void>((resolve) => (show = resolve));
/** React has taken the page over (App). */
export function interfaceTaken(): void {
  // A page opened in the background paints nothing until it is looked at.
  if (document.hidden) setTimeout(show);
  else requestAnimationFrame(() => setTimeout(show));
}

/** Resolves once MapLibre is there, or cannot be. */
const mapLibrary = taken
  .then(() => (webglSupported() ? loadMapLibre() : undefined))
  .catch(() => undefined);
/** Runs `task` as the page is idle, once MapLibre no longer needs the
 * connection: for what a person comes to later, and is large. */
export const afterMap = (task: () => void): void =>
  void mapLibrary.then(() => whenIdle(task));

/** Milliseconds after the interface in which a map whose files are kept here
 * is drawn; where they still come, there is time to spare after them too. */
const MAP_NEAR = 1000;
/** Runs `task` as the page is idle and the map is not about to be drawn: for
 * what a person comes to with a tap, which draws it if that is sooner. */
export const spare = (task: () => void): void =>
  void taken.then(() => setTimeout(() => whenIdle(task), MAP_NEAR));
