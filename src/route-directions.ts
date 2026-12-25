import type { Route, State } from './core';
import { missingDirections, sameRoad } from './directions';
import { onlineAttempt } from './offline';
import { osrmMatch } from './route-match';
import { calculate } from './routing';
import { markDirectionsChecked, updateSavedSteps } from './saved-routes';
import { legDistances } from './track-position';

const ROAD_CHANGED =
  'Directions not added: the road has changed. Calculate route to update it.';

/**
 * Turn directions for the routes that came without them, on an explicit use
 * of them (the itinerary opened, a course exported, the route printed), and
 * never a change to their geometry.
 */
export function routeDirections(deps: {
  state: () => State;
  /** Whether `route` is still the one shown, with no edit since the call. */
  following: (route: Route) => () => boolean;
  /** Runs requests for `route`, cancelled once it is no longer shown. */
  task: <T>(
    route: Route,
    work: (signal: AbortSignal) => Promise<T>,
  ) => Promise<T>;
  /** The saved entry `route` was opened from, if it still is. */
  savedAs: (route: Route) => string | undefined;
  /** What was found was stored in that entry. */
  stored: () => void;
  /** What is said of the request for the route shown (`status`) changed. */
  progress: (message: string) => void;
  /** The request for the route shown ended: its steps or its status changed. */
  ended: (route: Route) => void;
}) {
  /**
   * Asked per route, in flight or done, so re-rendering never asks again and
   * an export started meanwhile waits for the same request (#452).
   */
  const asked = new WeakMap<Route, Promise<void>>();
  /**
   * Routes whose directions failed (not offline): the next explicit use asks
   * once more, as "Try again later" says, never a re-render (#452).
   */
  const failed = new WeakSet<Route>();
  /** Progress or outcome of the request, per route. */
  const statuses = new WeakMap<Route, string>();
  /** Directions that failed offline wait for the connection (one attempt). */
  const whenOnline = onlineAttempt();

  /**
   * Adds missing turn directions without changing the geometry: map matching
   * for an imported track, or one step-only route request for a route saved
   * before directions existed (kept only when it follows the same road).
   */
  function add(route: Route, explicit = false): Promise<void> {
    const need = missingDirections(route);
    if (!need) return Promise.resolve();
    const before = asked.get(route);
    if (before && !(explicit && failed.has(route))) return before;
    failed.delete(route);
    const request = ask(route, need);
    asked.set(route, request);
    return request;
  }
  /** Stores an outcome in the saved entry; a failure keeps what it had. */
  function store(route: Route, write: (id: string) => Promise<unknown>): void {
    const id = deps.savedAs(route);
    if (id)
      void write(id)
        .then(deps.stored)
        .catch(() => undefined);
  }
  async function ask(
    route: Route,
    need: NonNullable<ReturnType<typeof missingDirections>>,
  ) {
    const state = deps.state();
    const shown = deps.following(route);
    const show = (message: string) => {
      statuses.set(route, message);
      if (shown()) deps.progress(message);
    };
    show('Finding directions…');
    try {
      const steps = await deps.task(route, async (signal) => {
        if (need === 'match')
          // Traces restart at every route point, so after an edit only the legs
          // next to the changed point are requested again; the rest is cached.
          return osrmMatch(
            state.osrm,
            route.segments,
            legDistances(
              route.segments,
              state.points.flatMap((p) => (p.coord ? [p.coord] : [])),
            ),
            shown,
            (done, all) => show(`Finding directions… ${done}/${all}`),
            signal,
          );
        // The router that made the saved route is asked first, so the fresh
        // route can follow the same road.
        const fresh = await calculate(
          structuredClone(state),
          shown,
          null,
          route.provider.startsWith('Valhalla') ? 'valhalla' : 'osrm',
          signal,
        );
        return sameRoad(route, fresh) ? fresh.steps : null;
      });
      if (!shown()) return;
      if (steps) {
        route.steps = steps;
        statuses.delete(route);
        store(route, (id) => updateSavedSteps(id, route));
      } else {
        statuses.set(route, ROAD_CHANGED);
        // Remembered in the saved entry: reopening does not ask again.
        store(route, markDirectionsChecked);
      }
    } catch (error) {
      if (!shown() || (error as Error).name === 'AbortError') return;
      // Offline: asked again when the connection returns, if the Itinerary is
      // open then, or the next time it opens; until then the route stays tried,
      // so re-rendering the summary asks nothing.
      if (
        whenOnline(() => {
          asked.delete(route);
          deps.ended(route);
        })
      ) {
        statuses.set(
          route,
          'No connection. Directions will be added when the connection returns.',
        );
      } else {
        failed.add(route);
        statuses.set(
          route,
          need === 'match'
            ? 'Directions unavailable for this track.'
            : 'Directions unavailable. Try again later.',
        );
      }
    }
    deps.ended(route);
  }
  return {
    add,
    /** What is said of the directions of `route`, if anything. */
    status: (route: Route) => statuses.get(route),
    /** Tried before, and the road had changed: says so and asks nothing. */
    changedBefore(route: Route) {
      asked.set(route, Promise.resolve());
      statuses.set(route, ROAD_CHANGED);
    },
  };
}
