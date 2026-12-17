/**
 * The printed route (#25): how its pages are cut and laid on A4 paper. Pure
 * functions, so the page order of a folded booklet and of the pocket book
 * can be tested without a printer; `src/print-ui.ts` builds the pages.
 */
import { profileParts, type ProfilePoint } from './elevation';

/** Booklet (A4 folded to A5) or Pocket (8 pages on one A4 sheet). */
export type PrintFormat = 'booklet' | 'pocket';
/** The map: the base map in gray, the track alone, or the app's colors. */
export type PrintMap = 'gray' | 'line' | 'color';
/** A page's size: half of an A4 sheet, or an eighth. */
export type PageSize = 'half' | 'eighth';

/** A4 in portrait, millimeters. */
export const A4_MM: [number, number] = [210, 297];

export const PAGE_SIZE: Record<PrintFormat, PageSize> = {
  booklet: 'half',
  pocket: 'eighth',
};

/** A page's width and height for a format, millimeters. */
export function pageMm(format: PrintFormat): [number, number] {
  const [w, h] = A4_MM;
  return format === 'booklet' ? [h / 2, w] : [h / 4, w / 2];
}

/**
 * Turn-by-turn rows and weather cards a page holds, by page size: step rows
 * have a fixed height (`src/style.css`, `.print-row`), so the count is known
 * without measuring; weather cards wrap, so fewer are planned than fit. The
 * first page of each part also carries its title, and the first weather page
 * of a booklet its map.
 */
export const ROWS: Record<
  PageSize,
  { steps: number; weatherFirst: number; weather: number }
> = {
  half: { steps: 14, weatherFirst: 3, weather: 7 },
  eighth: { steps: 7, weatherFirst: 3, weather: 3 },
};

/** Items cut into pages of `first` items, then `rest` items each. */
export function chunk<T>(items: T[], first: number, rest = first): T[][] {
  const pages: T[][] = [];
  let i = 0;
  while (i < items.length) {
    const size = pages.length ? rest : first;
    pages.push(items.slice(i, i + size));
    i += size;
  }
  return pages;
}

/**
 * A booklet's sheet sides in print order (sheet 1 front, sheet 1 back,
 * sheet 2 front...), each as its left and right page, 0-based, for
 * `count` pages padded to a multiple of 4. Printed on both sides, stacked
 * and folded in half, the pages read in order.
 */
export function bookletSides(count: number): [number, number][] {
  const n = Math.max(4, Math.ceil(count / 4) * 4);
  const sides: [number, number][] = [];
  for (let s = 0; s < n / 4; s++) {
    sides.push([n - 1 - 2 * s, 2 * s]);
    sides.push([2 * s + 1, n - 2 - 2 * s]);
  }
  return sides;
}

/**
 * How a landscape spread turns to fit a portrait sheet, by its side: the
 * front a quarter turn clockwise, the back counterclockwise, so the
 * printer's usual two-sided setting (flipping on the long edge) puts both
 * spreads the same way up and the folded booklet reads in order.
 */
export const sideTurn = (side: number): 'cw' | 'ccw' =>
  side % 2 ? 'ccw' : 'cw';

/**
 * The pocket book's 8 pages on one sheet, row by row (4 across, 2 down),
 * as 0-based page numbers; the top row prints upside down. Folded in eight,
 * cut along the middle and folded again, page 1 is the cover.
 */
export const POCKET_SLOTS = [4, 3, 2, 1, 5, 6, 7, 0] as const;
export const POCKET_PAGES = 8;

/**
 * Lightens a base map to light grays in place (RGBA pixels), so the track
 * printed in black over it stands out and little ink is used.
 */
export function grayMap(pixels: Uint8ClampedArray, strength = 0.45): void {
  for (let i = 0; i < pixels.length; i += 4) {
    const gray =
      0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
    const light = 255 - (255 - gray) * strength;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = light;
  }
}

/**
 * Moves marks (pixel centers) that would overlap an earlier one, so each
 * reads: the nearest free place on rings around it, in sixteen directions
 * starting up and to the right, inside `width` × `height` with `spacing` / 2
 * to spare and, when moved, `spacing` / 2 away from every point of `avoid`
 * (the track, which a moved mark would hide). The positions keep the order
 * of the input.
 */
export function separateMarks(
  marks: [number, number][],
  spacing: number,
  width = Infinity,
  height = Infinity,
  avoid: [number, number][] = [],
): [number, number][] {
  const placed: [number, number][] = [];
  const margin = spacing / 2;
  const free = ([x, y]: [number, number]) =>
    x >= margin &&
    y >= margin &&
    x <= width - margin &&
    y <= height - margin &&
    placed.every(([px, py]) => Math.hypot(px - x, py - y) >= spacing);
  const offTrack = ([x, y]: [number, number]) =>
    avoid.every(([ax, ay]) => Math.hypot(ax - x, ay - y) >= margin);
  for (const [x, y] of marks) {
    let at: [number, number] = [x, y];
    // Off the track first; anywhere free when the track leaves no room.
    for (const clear of [
      (p: [number, number]) => free(p) && offTrack(p),
      free,
    ]) {
      if (free(at)) break;
      let found = false;
      search: for (let ring = 1; ring <= 20; ring++)
        for (let k = 0; k < 16; k++) {
          const angle = -Math.PI / 4 + (k * Math.PI) / 8;
          const candidate: [number, number] = [
            x + Math.cos(angle) * spacing * ring,
            y + Math.sin(angle) * spacing * ring,
          ];
          if (clear(candidate)) {
            at = candidate;
            found = true;
            break search;
          }
        }
      if (found) break;
    }
    placed.push(at);
  }
  return placed;
}

/** An SVG line through profile points, in the figure's units. */
export const linePath = (
  points: ProfilePoint[],
  x: (at: number) => number,
  y: (ele: number) => number,
) =>
  points
    .map(
      (p, i) => `${i ? 'L' : 'M'}${x(p.at).toFixed(1)} ${y(p.ele).toFixed(1)}`,
    )
    .join('');

/**
 * SVG paths of the printed elevation profile, in the figure's units: the
 * line, which starts again at each GPX segment gap, and the area under it,
 * each segment closed down to `base` on its own so the fill never joins two
 * segments (#448).
 */
export function profilePaths(
  points: ProfilePoint[],
  x: (at: number) => number,
  y: (ele: number) => number,
  base: number,
): { line: string; area: string } {
  const parts = profileParts(points);
  const lines = parts.map((part) => linePath(part, x, y));
  const edge = (at: number) => +x(at).toFixed(1);
  return {
    line: lines.join(''),
    area: parts
      .map(
        (part, i) =>
          `${lines[i]}L${edge(part.at(-1)!.at)} ${base}L${edge(part[0].at)} ${base}Z`,
      )
      .join(''),
  };
}
