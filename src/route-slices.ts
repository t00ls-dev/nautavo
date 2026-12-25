import { append } from './arrays';
import { firstIndex, meters, type Coord } from './core';

/**
 * Stretches of the track by their distance along it, and the track cut at
 * them: what each coloring, the direction arrows and the lines of navigation
 * draw.
 */

export interface Range {
  /** Along-track distances in meters (GPX segment gaps excluded). */
  from: number;
  to: number;
  kind: string;
  /**
   * On a stretch travelled twice in opposite directions: in a coloring, on
   * the same road (each pass colors one half of the line).
   */
  repeated?: boolean;
  /**
   * On such a stretch, how far apart the passes are in meters (0 on the same
   * road), and on which side of its direction the pass lies away from the
   * other (1 right, -1 left).
   */
  separation?: number;
  side?: 1 | -1;
}

const longitudeDelta = (from: number, to: number) =>
  ((to - from + 540) % 360) - 180;
const between = (a: Coord, b: Coord, f: number): Coord => [
  a[0] + (b[0] - a[0]) * f,
  ((a[1] + longitudeDelta(a[1], b[1]) * f + 540) % 360) - 180,
];

/**
 * Splits the full-resolution track at range boundaries. Distances restart
 * nowhere and never span a GPX segment gap, as in `cumulativeTrack`.
 */
export function sliceByRanges(
  segments: Coord[][],
  ranges: Range[],
): {
  kind: string;
  repeated: boolean;
  separation?: number;
  side?: 1 | -1;
  coords: Coord[];
}[] {
  const out: {
    kind: string;
    repeated: boolean;
    separation: number | undefined;
    side: 1 | -1 | undefined;
    coords: Coord[];
    to: number;
  }[] = [];
  if (!ranges.length) return [];
  let total = 0;
  for (const segment of segments) {
    let current: (typeof out)[number] | null = null;
    for (let i = 1; i < segment.length; i++) {
      const a = segment[i - 1],
        b = segment[i],
        length = meters(a, b),
        start = total,
        end = total + length;
      total = end;
      if (length <= 0) continue;
      let position = start;
      while (position < end - 1e-9) {
        const range = ranges.find((r) => position >= r.from && position < r.to);
        if (!range) {
          // Outside every range: close the current slice and skip ahead.
          current = null;
          const next = ranges.find((r) => r.from > position);
          position = next ? Math.min(end, next.from) : end;
          continue;
        }
        const stop = Math.min(end, range.to);
        const p1 = between(a, b, (position - start) / length),
          p2 = between(a, b, (stop - start) / length);
        const repeated = !!range.repeated,
          { separation, side } = range;
        if (
          !current ||
          current.kind !== range.kind ||
          current.repeated !== repeated ||
          current.separation !== separation ||
          current.side !== side ||
          current.to !== position
        ) {
          current = {
            kind: range.kind,
            repeated,
            separation,
            side,
            coords: [p1],
            to: position,
          };
          out.push(current);
        }
        current.coords.push(p2);
        current.to = stop;
        position = stop;
      }
    }
  }
  return out.map(({ kind, repeated, separation, side, coords }) => ({
    kind,
    repeated,
    ...(separation !== undefined && { separation, side: side ?? 1 }),
    coords,
  }));
}

/**
 * Along-track distance of every point of each segment, counted as
 * `sliceByRanges` counts it, once per track.
 */
const measured = new WeakMap<Coord[][], number[][]>();
function measure(segments: Coord[][]): number[][] {
  let at = measured.get(segments);
  if (!at) {
    let total = 0;
    at = segments.map((segment) =>
      segment.map(
        (coord, i) => (total += i ? meters(segment[i - 1], coord) : 0),
      ),
    );
    measured.set(segments, at);
  }
  return at;
}
/** The first index of `values` (ascending) above `value`, or their length. */
const firstAbove = (values: number[], value: number) =>
  firstIndex(values.length, (i) => values[i] > value);
/**
 * The same pieces as `sliceByRanges`, for ranges in track order that do not
 * overlap, found by their ends on the measured track instead of a walk over
 * every edge: what a line redrawn many times a second needs (the travelled
 * and ahead lines of navigation). Between its cut ends a piece keeps the
 * track's own points.
 */
export function sliceInOrder(
  segments: Coord[][],
  ranges: Range[],
): { kind: string; repeated: boolean; coords: Coord[] }[] {
  const at = measure(segments);
  const out: {
    kind: string;
    repeated: boolean;
    coords: Coord[];
    to: number;
  }[] = [];
  for (const range of ranges) {
    const repeated = !!range.repeated;
    segments.forEach((segment, s) => {
      const d = at[s],
        last = segment.length - 1;
      const from = Math.max(range.from, d[0]),
        to = Math.min(range.to, d[last]);
      if (last < 1 || to - from <= 1e-9) return;
      // The edge from point i - 1 to i holds `from`; the one to j + 1, `to`.
      const i = Math.max(1, firstAbove(d, from)),
        j = Math.min(last, firstAbove(d, to - 1e-9)) - 1;
      const cut = (distance: number, k: number) =>
        between(
          segment[k - 1],
          segment[k],
          (distance - d[k - 1]) / (d[k] - d[k - 1]),
        );
      const coords = [cut(from, i)];
      for (let k = i; k <= j; k++) if (d[k] > d[k - 1]) coords.push(segment[k]);
      coords.push(cut(to, j + 1));
      const previous = out.at(-1);
      // Touching ranges of the same kind are one piece, as in `sliceByRanges`.
      if (
        previous &&
        previous.kind === range.kind &&
        previous.repeated === repeated &&
        previous.to === from &&
        d[0] < from
      ) {
        append(previous.coords, coords.slice(1));
        previous.to = to;
      } else out.push({ kind: range.kind, repeated, coords, to });
    });
  }
  return out.map(({ kind, repeated, coords }) => ({ kind, repeated, coords }));
}
