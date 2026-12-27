// The drawing of a saved route's line (src/route-sketch.ts), read back from
// its path and compared with the geometry it is of, for the unit tests and the
// browser specs.
import type { Coord } from '../src/core';
import { SKETCH_SIZE, sketchPath } from '../src/route-sketch';

/** A place in the drawing, in its pixels. */
export type Place = [number, number];

/** The path of `segments`, drawn at once; `paused` hears each pause in it. */
export function draw(segments: Coord[][], paused = () => {}): string {
  const drawing = sketchPath(segments);
  for (;;) {
    const step = drawing.next();
    if (step.done) return step.value;
    paused();
  }
}

/** The lines of a drawing's path, one for each time its pen was lifted. */
export function lineOf(path: string): Place[][] {
  if (!/^(M[\d.]+ [\d.]+(h0)?(L[\d.]+ [\d.]+)*)*$/.test(path))
    throw new Error(`Not a drawing's path: ${path.slice(0, 80)}`);
  return path
    .split('M')
    .slice(1)
    .map((line) =>
      line
        .replace('h0', '')
        .split('L')
        .map((place) => place.split(' ').map(Number) as Place),
    );
}

/** How far `place` is from the nearest of `lines`. */
export function distance([x, y]: Place, lines: Place[][]): number {
  let nearest = Infinity;
  for (const line of lines)
    line.forEach(([bx, by], i) => {
      const [ax, ay] = line[Math.max(0, i - 1)];
      const [dx, dy] = [bx - ax, by - ay];
      const length = dx * dx + dy * dy;
      const along = length
        ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length))
        : 0;
      nearest = Math.min(
        nearest,
        Math.hypot(x - ax - along * dx, y - ay - along * dy),
      );
    });
  return nearest;
}

const RAD = Math.PI / 180;
/** Web Mercator, apart from the app's own, in degrees of longitude. */
const mercator = ([lat, lon]: Coord): Place => [
  lon,
  -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD,
];
/** Where `track`'s points fall in the drawing: framed whole and centered. One
 * over the antimeridian has its west side after 180°. */
function placed(track: Coord[][]): Place[][] {
  const lons = track.flat().map(([, lon]) => lon);
  const over = lons.some((lon) => lon > 170) && lons.some((lon) => lon < -170);
  const flat = track.map((segment) =>
    segment.map(([lat, lon]) =>
      mercator([lat, over && lon < 0 ? lon + 360 : lon]),
    ),
  );
  const [xs, ys] = [0, 1].map((axis) => flat.flat().map((p) => p[axis]));
  const span = (all: number[]) => {
    const [low, high] = [
      all.reduce((a, b) => Math.min(a, b)),
      all.reduce((a, b) => Math.max(a, b)),
    ];
    return { middle: (low + high) / 2, size: high - low };
  };
  const [x, y] = [span(xs), span(ys)];
  const scale = 38 / Math.max(x.size, y.size);
  return flat.map((segment) =>
    segment.map(([px, py]) => [
      SKETCH_SIZE / 2 + (px - x.middle) * scale,
      SKETCH_SIZE / 2 + (py - y.middle) * scale,
    ]),
  );
}
/** How far the points of `track` are from the drawing `path` at most, and the
 * drawing's from the track, in pixels. */
export function apart(path: string, track: Coord[][]) {
  const drawing = lineOf(path);
  const lines = placed(track);
  const far = (points: Place[], of: Place[][]) =>
    points.reduce((most, p) => Math.max(most, distance(p, of)), 0);
  return {
    missing: far(lines.flat(), drawing),
    added: far(drawing.flat(), lines),
  };
}
