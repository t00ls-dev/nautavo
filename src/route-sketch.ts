import type { Coord } from './core';
import { trackProjection } from './track-frame';

/**
 * The small drawing of a route's line in Saved routes (#465), as the path of
 * an SVG of `SKETCH_SIZE` × `SKETCH_SIZE`: made on the device from the saved
 * geometry alone, which it only reads.
 */

/** The drawing's side, in pixels of the row. */
export const SKETCH_SIZE = 48;
/** Room for the line's width around it, px. */
const PAD = 5;
/** The places told apart, squares of this side, px. */
const CELL = 0.3;
const CELLS = Math.ceil(SKETCH_SIZE / CELL);
/** The shortest stretch drawn, px: longer than a cell is across, so the line
 * leaves the one it is in. Both together stay under a pixel. */
const STEP = 0.43;
/** The points read, or places marked, between two pauses. */
const SLICE = 2000;

/**
 * Longitudes that go on from the one before by the shortest way, past 180
 * when needed: a track over the antimeridian stays in one piece.
 */
function unwrapped() {
  let last: number | undefined;
  return (lon: number) => {
    if (last !== undefined && Math.abs(lon - last) > 180)
      lon -= 360 * Math.round((lon - last) / 360);
    return (last = lon);
  };
}
/** The corners of the box around `segments`, their longitudes `unwrapped`. */
function* corners(
  segments: readonly Coord[][],
): Generator<undefined, [Coord, Coord]> {
  const unwrap = unwrapped();
  let read = 0;
  let [south, west, north, east] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const segment of segments)
    for (const coord of segment) {
      const lat = coord[0],
        x = unwrap(coord[1]);
      if (lat < south) south = lat;
      if (lat > north) north = lat;
      if (x < west) west = x;
      if (x > east) east = x;
      if (++read % SLICE === 0) yield;
    }
  return [
    [south, west],
    [north, east],
  ];
}

/**
 * The line of `segments`, each apart from the others, framed whole; empty
 * without a point. A stretch that would only go over what is drawn is left out,
 * so the path stays short however many points or laps there are. It pauses
 * along the way, so whoever asks can spread a long track over several tasks.
 */
export function* sketchPath(
  segments: readonly Coord[][],
): Generator<undefined, string> {
  if (!segments.some((segment) => segment.length)) return '';
  const [low, high] = yield* corners(segments);
  const { project } = trackProjection(
    [low, high],
    SKETCH_SIZE,
    SKETCH_SIZE,
    1,
    { top: PAD, side: PAD, bottom: PAD },
  );
  // How far, in degrees, surely stays under half a step wherever the track is:
  // most points of a long one are left out by it, before the projection.
  const nearLon = STEP / 2 / (project([0, 1])[0] - project([0, 0])[0]);
  const nearLat =
    nearLon *
    Math.cos((Math.max(Math.abs(low[0]), Math.abs(high[0])) * Math.PI) / 180);
  const drawn = new Uint8Array(CELLS * CELLS);
  /** Marks the place as drawn. False: it was. */
  const mark = (x: number, y: number) => {
    const cell = Math.floor(y / CELL) * CELLS + Math.floor(x / CELL);
    if (drawn[cell]) return false;
    drawn[cell] = 1;
    return true;
  };
  const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const unwrap = unwrapped();
  let path = '';
  let work = 0;
  for (const segment of segments) {
    const last = segment.length - 1;
    let x = 0,
      y = 0,
      drawnLat = Infinity,
      drawnLon = Infinity;
    /** Whether the path has come to (x, y). */
    let there = false;
    for (let i = 0; i <= last; i++) {
      if (++work > SLICE) {
        work = 0;
        yield;
      }
      const lat = segment[i][0],
        lon = unwrap(segment[i][1]);
      if (
        i < last &&
        Math.abs(lon - drawnLon) < nearLon &&
        Math.abs(lat - drawnLat) < nearLat
      )
        continue;
      const [nextX, nextY] = project([lat, lon]);
      const far = Math.hypot(nextX - x, nextY - y);
      if (!i) {
        // Of no length, which round ends draw as a dot.
        there = mark(nextX, nextY);
        if (there) path += `M${at(nextX, nextY)}h0`;
      } else if (far < STEP && i < last) continue;
      else {
        const steps = Math.ceil((far / CELL) * 2);
        work += steps;
        let fresh = false;
        for (let step = 1; step <= steps; step++) {
          const part = step / steps;
          if (mark(x + (nextX - x) * part, y + (nextY - y) * part))
            fresh = true;
        }
        if (fresh) path += `${there ? '' : `M${at(x, y)}`}L${at(nextX, nextY)}`;
        there = fresh;
      }
      [x, y, drawnLat, drawnLon] = [nextX, nextY, lat, lon];
    }
  }
  return path;
}
