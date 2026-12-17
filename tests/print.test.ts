import { describe, expect, it } from 'vitest';
import {
  bookletSides,
  chunk,
  grayMap,
  pageMm,
  POCKET_PAGES,
  POCKET_SLOTS,
  profilePaths,
  separateMarks,
  sideTurn,
} from '../src/print';

describe('printed route (#25)', () => {
  it('cuts rows into pages, the first holding its own count', () => {
    expect(chunk([1, 2, 3, 4, 5, 6, 7], 2, 3)).toEqual([
      [1, 2],
      [3, 4, 5],
      [6, 7],
    ]);
    expect(chunk([], 4)).toEqual([]);
  });

  it('orders a booklet so the folded sheets read in order', () => {
    // 8 pages on two sheets: front 8|1, back 2|7, then 6|3 and 4|5.
    expect(bookletSides(8)).toEqual([
      [7, 0],
      [1, 6],
      [5, 2],
      [3, 4],
    ]);
    // Short documents still fill one sheet, both sides.
    expect(bookletSides(1)).toEqual([
      [3, 0],
      [1, 2],
    ]);
    // Every page appears once, whatever the count.
    for (const count of [4, 5, 12, 13]) {
      const pages = bookletSides(count)
        .flat()
        .sort((a, b) => a - b);
      expect(pages).toEqual([...pages.keys()]);
      expect(pages.length % 4).toBe(0);
    }
  });

  it('places the pocket book pages on one sheet', () => {
    expect([...POCKET_SLOTS].sort()).toEqual([...Array(POCKET_PAGES).keys()]);
    // The cover sits at the bottom right, the back cover beside it.
    expect(POCKET_SLOTS[7]).toBe(0);
    expect(POCKET_SLOTS[6]).toBe(7);
  });

  it('sizes the pages of each format from an A4 sheet', () => {
    expect(pageMm('booklet')).toEqual([148.5, 210]);
    expect(pageMm('pocket')).toEqual([74.25, 105]);
  });

  it('turns the back of each booklet sheet the other way', () => {
    expect([0, 1, 2, 3].map(sideTurn)).toEqual(['cw', 'ccw', 'cw', 'ccw']);
  });

  it('moves a number off a point too close to an earlier one', () => {
    const [a, b, c] = separateMarks(
      [
        [100, 100],
        [110, 100],
        [400, 100],
      ],
      46,
    );
    expect(a).toEqual([100, 100]);
    expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeGreaterThanOrEqual(46);
    expect(c).toEqual([400, 100]);
  });

  it('keeps marks apart on an out-and-back, inside the map', () => {
    // Ten weather marks out and the same ten back along a diagonal, in a
    // booklet's weather map as drawn (967 × 567 pixels).
    const out = Array.from(
      { length: 10 },
      (_, i) => [150 + i * 70, 120 + i * 35] as [number, number],
    );
    const placed = separateMarks([...out, ...out], 104, 967, 567);
    for (const [i, [x, y]] of placed.entries()) {
      expect(x).toBeGreaterThanOrEqual(52);
      expect(x).toBeLessThanOrEqual(915);
      expect(y).toBeGreaterThanOrEqual(52);
      expect(y).toBeLessThanOrEqual(515);
      for (const [j, [ox, oy]] of placed.entries())
        if (j < i)
          expect(Math.hypot(ox - x, oy - y)).toBeGreaterThanOrEqual(103.9);
    }
  });

  it('turns the base map into light grays', () => {
    const pixels = new Uint8ClampedArray([0, 0, 0, 255, 255, 0, 0, 255]);
    grayMap(pixels);
    // Black becomes a mid gray, so the black track stands out.
    expect(pixels[0]).toBe(pixels[1]);
    expect(pixels[0]).toBeGreaterThan(130);
    expect(pixels[4]).toBeGreaterThan(pixels[0]);
    expect(pixels[3]).toBe(255);
  });

  it('closes the profile area of each GPX segment on its own base (#448)', () => {
    const x = (at: number) => at / 10,
      y = (ele: number) => 200 - ele / 5;
    const climb = [
      { at: 0, ele: 100 },
      { at: 5000, ele: 220 },
    ];
    // One segment: the same paths as before segments were closed apart.
    const line = 'M0.0 180.0L500.0 156.0';
    expect(profilePaths(climb, x, y, 200)).toEqual({
      line,
      area: `${line}L500 200L0 200Z`,
    });
    // A flat segment at 500 m starting at the climb's summit distance.
    const both = profilePaths(
      [...climb, { at: 5000, ele: 500, gap: true }, { at: 10000, ele: 500 }],
      x,
      y,
      200,
    );
    expect(both.line).toBe(`${line}M500.0 100.0L1000.0 100.0`);
    expect(both.area).toBe(
      `${line}L500 200L0 200ZM500.0 100.0L1000.0 100.0L1000 200L500 200Z`,
    );
  });
});
