import type { Coord, Route, State } from './core';
import {
  attributePlan,
  edgeRanges,
  MAX_PIECES,
  type EdgeRange,
} from './road-attributes';
import { ValhallaLimitError, valhallaAttributes } from './valhalla-trace';
import { onlineAttempt } from './offline';
import { indexTrack, legDistances } from './track-position';

/**
 * Road attributes along the route, for the colorings that need them
 * (Surface, #305, and Crossings, #39; no tab) and for a terrain elevation
 * profile, levelled across tunnels and bridges: the matched edges as
 * along-track ranges. They are asked from Valhalla only on those explicit
 * choices (a coloring, or the profile loaded by opening Elevation), once for
 * all of them, and stay in page memory.
 */

/** Quiet time before asking for a new route while a coloring needs them. */
const SETTLE_MS = 2000;

/** Who needs the attributes: a coloring, or the elevation profile. */
export type AttributeUser = 'surface' | 'crossings' | 'elevation';
/** What a coloring's legend says; the profile shows nothing of it. */
const MESSAGES: Record<
  Exclude<AttributeUser, 'elevation'>,
  {
    loading: string;
    unavailable: string;
    offline: string;
    tooLong: (pieces: number) => string;
  }
> = {
  surface: {
    loading: 'Loading surface…',
    unavailable: 'Surface unavailable.',
    offline:
      'No connection. The surface will load when the connection returns.',
    tooLong: (n) =>
      `Surface is not available for this route: it would need more than ${n} requests.`,
  },
  crossings: {
    loading: 'Loading crossings…',
    unavailable: 'Crossings unavailable.',
    offline:
      'No connection. The crossings will load when the connection returns.',
    tooLong: (n) =>
      `Crossings are not available for this route: they would need more than ${n} requests.`,
  },
};

export function setupRoadAttributes(deps: {
  state: () => State;
  /** The coloring that needs the attributes now, or null. */
  wanted: () => AttributeUser | null;
  /** Called when the attributes or their status change, so users redraw. */
  onChange: () => void;
}) {
  /** Attributes that failed offline wait for the connection (one attempt). */
  const whenOnline = onlineAttempt();
  let route: Route | null = null,
    loaded: { edges: EdgeRange[]; total: number } | null = null,
    // A message key, or the text of a limit error, and whether it failed.
    status: {
      key: 'loading' | 'unavailable' | 'offline' | 'tooLong' | null;
      text?: string;
      error: boolean;
    } | null = null,
    revision = 0,
    settle: ReturnType<typeof setTimeout> | undefined;

  function message(next: typeof status) {
    status = next;
    deps.onChange();
  }
  /** Offline: says so and asks once more when the connection returns. */
  function offline(current: () => boolean): boolean {
    const waiting = whenOnline(() => {
      if (current()) void load();
    });
    if (waiting) message({ key: 'offline', error: false });
    return waiting;
  }

  /** Along-track distance of each route point, so pieces restart there. */
  function legBounds(target: Route): number[] {
    const points = (
      target.snapped ?? deps.state().points.map((p) => p.coord)
    ).filter((c): c is Coord => !!c);
    return legDistances(target.segments, points);
  }

  async function load() {
    if (!route || !deps.wanted() || loaded) return;
    const target = route,
      mine = ++revision;
    const current = () => route === target && revision === mine;
    const plan = attributePlan(target.segments, legBounds(target));
    if (!plan) {
      message({ key: 'tooLong', error: false });
      return;
    }
    message({ key: 'loading', error: false });
    try {
      const results = await valhallaAttributes(
        deps.state().valhalla,
        plan,
        current,
      );
      if (!current()) return;
      if (results.every((r) => r === 'failed')) {
        if (!offline(current)) message({ key: 'unavailable', error: true });
        return;
      }
      loaded = {
        edges: results.flatMap((r, i) =>
          r && r !== 'failed' ? edgeRanges(plan[i], r) : [],
        ),
        total: indexTrack(target.segments).total,
      };
      message(null);
    } catch (error) {
      if (!current() || (error as Error).name === 'AbortError') return;
      if (!(error instanceof ValhallaLimitError) && offline(current)) return;
      message(
        error instanceof ValhallaLimitError
          ? { key: null, text: error.message, error: true }
          : { key: 'unavailable', error: true },
      );
    }
  }

  return {
    /** A new route resets the attributes; they are asked again once settled. */
    setRoute(next: Route | null) {
      if (next === route) return;
      route = next;
      loaded = null;
      revision++;
      clearTimeout(settle);
      message(route && deps.wanted() ? { key: 'loading', error: false } : null);
      if (route && deps.wanted())
        settle = setTimeout(() => void load(), SETTLE_MS);
    },
    /** The matched edges of the current route and its length, when loaded. */
    loaded: () => loaded,
    /** Loading or failed, for the legend, in the asking coloring's words. */
    status(): { text: string; retry?: () => void } | null {
      const user = deps.wanted();
      if (!status || !user || user === 'elevation') return null;
      const words = MESSAGES[user];
      const text =
        status.key === 'tooLong'
          ? words.tooLong(MAX_PIECES)
          : status.key
            ? words[status.key]
            : (status.text ?? '');
      return status.error ? { text, retry: () => void load() } : { text };
    },
    /** A coloring that needs them was chosen: load them now if missing. */
    want() {
      if (route && !loaded && deps.wanted()) {
        clearTimeout(settle);
        void load();
      }
    },
  };
}
