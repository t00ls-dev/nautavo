import { describe, expect, it } from 'vitest';
import {
  LABEL_GAP,
  placeLabels,
  shorterPlaces,
  squareAt,
  type LabelPlace,
  type MapLabel,
} from '../src/label-places';
import type { Box, Pixel } from '../src/planner-map';

const MAP = { width: 390, height: 500 };
const SIZE = { width: 90, height: 24 };
const label = (x: number, y: number, now: LabelPlace | null = null) =>
  ({ point: { x, y }, ...SIZE, now }) satisfies MapLabel;
const boxOf = ({ point }: MapLabel, place: LabelPlace): Box => ({
  left: point.x + place.x,
  top: point.y + place.y,
  right: point.x + place.x + SIZE.width,
  bottom: point.y + place.y + SIZE.height,
});
const touch = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
/** Points of the line from a label's point to its edge. */
const along = ({ point }: MapLabel, { end }: LabelPlace): Pixel[] =>
  Array.from({ length: 101 }, (_, i) => ({
    x: point.x + (end.x * i) / 100,
    y: point.y + (end.y * i) / 100,
  }));
const inside = (box: Box, { x, y }: Pixel) =>
  touch(box, squareAt({ x, y }, 0.01));

/** What a set of places covers, checked apart from the code that chose it. */
function problems(
  labels: MapLabel[],
  places: (LabelPlace | null)[],
  covers: Box[] = [],
  marks: Box[] = [],
): string[] {
  const found: string[] = [];
  labels.forEach((mine, i) => {
    const place = places[i];
    if (!place) return;
    const box = boxOf(mine, place);
    if (
      box.left < 0 ||
      box.top < 0 ||
      box.right > MAP.width ||
      box.bottom > MAP.height
    )
      found.push(`${i} leaves the map`);
    if (covers.some((cover) => touch(cover, box)))
      found.push(`${i} under the interface`);
    if (marks.some((mark) => touch(mark, box))) found.push(`${i} on a mark`);
    if (
      marks.some(
        (mark) =>
          !inside(mark, mine.point) &&
          along(mine, place).some((at) => inside(mark, at)),
      )
    )
      found.push(`${i}'s line over a mark`);
    if (Math.hypot(place.end.x, place.end.y) > 118)
      found.push(`${i}'s line too long`);
    labels.forEach((other, j) => {
      const there = places[j];
      if (i === j || !there) return;
      if (j > i && touch(box, boxOf(other, there))) found.push(`${i} on ${j}`);
      if (along(mine, place).some((at) => inside(boxOf(other, there), at)))
        found.push(`${i}'s line over ${j}`);
    });
    // The ring as drawn, 12 px, also of a point whose label is hidden.
    labels.forEach((other, j) => {
      if (i !== j && touch(box, squareAt(other.point, 12)))
        found.push(`${i} on ${j}'s ring`);
    });
  });
  return found;
}

describe('places of the peak labels (#544)', () => {
  it('puts a label alone below its point', () => {
    expect(placeLabels([label(200, 200)], MAP, [], [])).toEqual([
      { x: -45, y: LABEL_GAP, side: 'below', end: { x: 0, y: LABEL_GAP } },
    ]);
  });

  it('keeps labels apart whatever is close to their points', () => {
    const sheet = { left: 0, top: 380, right: 390, bottom: 500 },
      tools = { left: 336, top: 10, right: 380, bottom: 198 };
    for (const points of [
      [200, 200, 200, 200, 200, 200],
      [200, 200, 204, 201, 208, 199],
      [200, 200, 200, 200, 230, 215],
      [6, 6, 6, 6, 6, 6],
      [330, 100, 330, 100, 326, 110],
      [200, 376, 200, 376, 190, 370],
      [30, 374, 33, 374, 30, 374],
    ]) {
      const labels = [0, 2, 4].map((i) => label(points[i], points[i + 1]));
      const marks = [
        squareAt(labels[0].point, 22),
        squareAt({ x: points[0] + 30, y: points[1] - 10 }, 14),
      ];
      const places = placeLabels(labels, MAP, [sheet, tools], marks);
      expect(places.every(Boolean)).toBe(true);
      expect(problems(labels, places, [sheet, tools], marks)).toEqual([]);
    }
  });

  it('keeps a label exactly where it is until something reaches it', () => {
    const labels = [label(200, 200), label(200, 200)];
    const first = placeLabels(labels, MAP, [], []);
    const moved = labels.map((l, i) => ({
      ...l,
      point: { x: 260, y: 120 },
      now: first[i],
    }));
    placeLabels(moved, MAP, [], []).forEach((place, i) =>
      expect(place).toBe(first[i]),
    );
  });

  it('moves only the label something reaches', () => {
    const labels = [label(200, 200), label(200, 200)];
    const first = placeLabels(labels, MAP, [], []);
    // Over the one below its point, clear of the one above it.
    const cover = { left: 240, top: 212, right: 390, bottom: 500 };
    const places = placeLabels(
      labels.map((l, i) => ({ ...l, now: first[i] })),
      MAP,
      [cover],
      [],
    );
    expect(first.map((place) => place!.side)).toEqual(['below', 'above']);
    expect(places[0]).not.toEqual(first[0]);
    expect(places[1]).toBe(first[1]);
  });

  it('moves a label only a little when something reaches it, on the same side', () => {
    const [now] = placeLabels([label(200, 200)], MAP, [], []);
    const reached = { left: 243, top: 190, right: 260, bottom: 260 };
    const [slid] = placeLabels([label(200, 200, now)], MAP, [reached], []);
    expect(slid!.y).toBeGreaterThanOrEqual(LABEL_GAP - 0.01);
    expect(Math.hypot(slid!.x - now!.x, slid!.y - now!.y)).toBeLessThan(9);
  });

  it('moves one label farther rather than two a little', () => {
    const below = {
      x: -45,
      y: LABEL_GAP,
      side: 'below',
      end: { x: 0, y: LABEL_GAP },
    } satisfies LabelPlace;
    // Side by side, 10 px apart: the first cannot slide clear of what comes
    // from its left without the second, but it can go lower by itself.
    const cover = { left: 60, top: 100, right: 120, bottom: 400 };
    const labels = [label(150, 240, below), label(250, 240, below)];
    const places = placeLabels(labels, MAP, [cover], []);
    expect(problems(labels, places, [cover])).toEqual([]);
    expect(places[0]).not.toEqual(below);
    expect(places[1]).toBe(below);
  });

  it('keeps a label on its side of the point, even farther from it', () => {
    const [now] = placeLabels([label(200, 240)], MAP, [], []);
    // It takes the place below the point; the one above it is free.
    const cover = { left: 165, top: 245, right: 225, bottom: 305 };
    const [place] = placeLabels([label(200, 240, now)], MAP, [cover], []);
    expect(now!.side).toBe('below');
    expect(place!.y).toBeGreaterThan(LABEL_GAP);
  });

  it('takes a new place with room around it', () => {
    // Half a pixel from the place below the point.
    const cover = { left: 245.5, top: 100, right: 260, bottom: 400 };
    const [place] = placeLabels([label(200, 200)], MAP, [cover], []);
    const { right } = boxOf(label(200, 200), place!);
    expect(cover.left - right).toBeGreaterThanOrEqual(1);
  });

  it("keeps off the ring of another label's point, however near the points", () => {
    for (let away = 0; away <= 45; away++)
      for (let turn = 0; turn < 360; turn += 15) {
        const at = (px: number) =>
          label(
            200 + px * Math.cos((turn * Math.PI) / 180),
            200 + px * Math.sin((turn * Math.PI) / 180),
          );
        // Placed at first, and kept from when the points were together.
        const labels = [at(0), at(away)];
        const first = placeLabels([at(0), at(0)], MAP, [], []);
        const kept = labels.map((l, i) => ({ ...l, now: first[i] }));
        for (const set of [labels, kept])
          expect(
            problems(set, placeLabels(set, MAP, [], [])),
            `${away} px apart, turned ${turn}`,
          ).toEqual([]);
      }
  });

  it('keeps off the ring of a point at the edge whose label is hidden', () => {
    // Beside its point, over the part that shows of the other's ring.
    const now = {
      x: -LABEL_GAP - SIZE.width,
      y: -SIZE.height / 2,
      side: 'left',
      end: { x: -LABEL_GAP, y: 0 },
    } satisfies LabelPlace;
    const near = [label(200, 488, now), label(130, 501)];
    expect(problems(near, [now, null])).toEqual(["0 on 1's ring"]);
    const places = placeLabels(near, MAP, [], []);
    expect(places[1]).toBeNull();
    expect(problems(near, places)).toEqual([]);
  });

  it('covers something rather than draw a line too long to follow', () => {
    // A corridor, with room for a label only 140 px from the point.
    const covers = [
      { left: 0, top: 0, right: 240, bottom: 240 },
      { left: 0, top: 260, right: 240, bottom: 500 },
    ];
    const [place] = placeLabels([label(100, 250)], MAP, covers, []);
    expect(Math.hypot(place!.end.x, place!.end.y)).toBeLessThanOrEqual(118);
  });

  it('leaves out a label whose point cannot be seen', () => {
    const cover = { left: 0, top: 380, right: 390, bottom: 500 };
    const labels = [label(200, 200), label(200, 400), label(-3, 200)];
    const places = placeLabels(labels, MAP, [cover], []);
    expect(places.map(Boolean)).toEqual([true, false, false]);
  });

  it('gives every label a place where there is no room for all', () => {
    const small = { width: 100, height: 40 };
    const labels = [label(50, 20), label(50, 20), label(50, 20)];
    const places = placeLabels(labels, small, [], []);
    expect(places.every(Boolean)).toBe(true);
  });

  it('places the labels anew only when their lines get clearly shorter', () => {
    const far = {
      x: -45,
      y: 90,
      side: null,
      end: { x: 0, y: 90 },
    } satisfies LabelPlace;
    expect(shorterPlaces([label(200, 200, far)], 60, MAP, [], [])).toEqual(
      placeLabels([label(200, 200)], MAP, [], []),
    );
    const near = { ...far, y: 40, end: { x: 0, y: 40 } };
    expect(shorterPlaces([label(200, 200, near)], 60, MAP, [], [])).toBeNull();
  });
});
