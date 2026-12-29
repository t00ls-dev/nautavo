import type { Box, Pixel } from './planner-map';

/**
 * Where the labels of a few points close together go on a map (#544): all of
 * them at once, each clear of the others, of the marks and points of the
 * track and of the interface over the map, beside its point or, where there
 * is no room, farther with a line to it. A label stays exactly where it is
 * while that place is clear. No DOM here: boxes in map pixels in, places out.
 */

/** Where a label lies: its box's top left corner, px from its point. */
export interface LabelPlace extends Pixel {
  /**
   * The side of its point the label hangs on, close enough for its pointer
   * to reach the point; null when only a line ties them.
   */
  side: 'below' | 'above' | 'right' | 'left' | null;
  /** The end of that line on the label's edge, px from the point. */
  end: Pixel;
}
interface LabelSize {
  width: number;
  height: number;
}
export interface MapLabel extends LabelSize {
  /** Its point, map pixels. */
  point: Pixel;
  /** The place it has, or null before the first one. */
  now: LabelPlace | null;
}

/** Room between a point and its label, px. */
export const LABEL_GAP = 12;
/** Room a label takes a new place with, px; it keeps one while nothing touches it. */
const ROOM = 1;
/** The square kept free for a point's ring, px: 12 px drawn, and 1 px around. */
const RING = 14;
/** Lines out of points this near part there, px, and may cross. */
const SAME_POINT = 8;
/** The longest line between a point and its label, px. */
const LONGEST = 118;
/** How far from its point a label is tried, px. */
const REACHES = [LABEL_GAP, 18, 24, 32, 42, 54, 68, 84, 100, LONGEST];
/** Degrees clockwise from east, in order of preference: below, above, beside. */
const ANGLES = [
  90, 270, 0, 180, 45, 135, 315, 225, 65, 115, 295, 245, 25, 155, 335, 205,
];
/** How far a label below or above slides along its point, of its half width. */
const SLIDES = [-1, 1, -0.5, 0.5, -0.25, 0.25, -0.75, 0.75];
/** How far a label is tried from the place it has, px, in `TURNS` directions. */
const STEPS = [4, 8, 16, 32, 64],
  TURNS = 16;
/** Room the pointer needs from a label's rounded ends, px. */
const POINTER = 10;
/**
 * What moving a label costs besides its way, px: more than any two ways
 * together, so the fewest labels move; and to another side of its point.
 */
const MOVED = 1000,
  OTHER_SIDE = 250;

export const touches = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
/** The area two boxes share, px². */
export const shared = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const grown = (box: Box, by: number): Box => ({
  left: box.left - by,
  top: box.top - by,
  right: box.right + by,
  bottom: box.bottom + by,
});
/** The square of `size` px around a point. */
export const squareAt = ({ x, y }: Pixel, size: number): Box =>
  grown({ left: x, top: y, right: x, bottom: y }, size / 2);
const holds = (box: Box, { x, y }: Pixel) =>
  x > box.left && x < box.right && y > box.top && y < box.bottom;
const within = (at: number, from: number, to: number) =>
  Math.min(to, Math.max(from, at));
const apartBy = (a: Pixel, b: Pixel) => Math.hypot(a.x - b.x, a.y - b.y);

interface Line {
  from: Pixel;
  to: Pixel;
}
/** Whether a line enters a box. */
function enters({ from, to }: Line, box: Box): boolean {
  let start = 0,
    end = 1;
  const dx = to.x - from.x,
    dy = to.y - from.y;
  for (const [step, room] of [
    [-dx, from.x - box.left],
    [dx, box.right - from.x],
    [-dy, from.y - box.top],
    [dy, box.bottom - from.y],
  ]) {
    if (!step) {
      if (room <= 0) return false;
    } else if (step < 0) start = Math.max(start, room / step);
    else end = Math.min(end, room / step);
    if (start >= end) return false;
  }
  return true;
}
/** Whether two lines cross. */
function cross(a: Line, b: Line): boolean {
  const turn = (p: Pixel, q: Pixel, r: Pixel) =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return (
    turn(a.from, a.to, b.from) !== turn(a.from, a.to, b.to) &&
    turn(b.from, b.to, a.from) !== turn(b.from, b.to, a.to)
  );
}

/** The place of a label with its corner at `x`, `y` from its point. */
function placeAt(x: number, y: number, { width, height }: LabelSize) {
  const near = (distance: number) => Math.abs(distance - LABEL_GAP) < 0.5;
  const over = -x >= POINTER && -x <= width - POINTER,
    level = Math.abs(y + height / 2) < 0.5;
  const side =
    over && near(y)
      ? 'below'
      : over && near(-y - height)
        ? 'above'
        : level && near(x)
          ? 'right'
          : level && near(-x - width)
            ? 'left'
            : null;
  // The line ends short of the rounded ends when it comes from below or above.
  const inset = y < 0 && y + height > 0 ? 0 : POINTER;
  const end = {
    x: within(0, x + inset, x + width - inset),
    y: within(0, y, y + height),
  };
  return { x, y, side, end } satisfies LabelPlace;
}
/** Not on the point's ring, nor on a line too long to follow. */
const reaches = ({ x, y, end }: LabelPlace, { width, height }: LabelSize) =>
  Math.hypot(Math.max(x, 0, -x - width), Math.max(y, 0, -y - height)) >
    LABEL_GAP - 0.01 && Math.hypot(end.x, end.y) <= LONGEST;

/** Every place a label may take, the ones preferred at first in front. */
function placesFor(size: LabelSize): LabelPlace[] {
  const { width, height } = size;
  const at = (reach: number, angle: number, slide = 0) => {
    const turn = (angle * Math.PI) / 180;
    return placeAt(
      Math.cos(turn) * (reach + width / 2) +
        slide * (width / 2 - LABEL_GAP) -
        width / 2,
      Math.sin(turn) * (reach + height / 2) - height / 2,
      size,
    );
  };
  return REACHES.flatMap((reach) => [
    ...ANGLES.map((angle) => at(reach, angle)),
    ...[90, 270].flatMap((angle) =>
      SLIDES.map((slide) => at(reach, angle, slide)),
    ),
  ]).filter((place) => reaches(place, size));
}
/** The places a label can slide to from the one it has. */
function placesNear(now: LabelPlace, size: LabelSize): LabelPlace[] {
  return STEPS.flatMap((step) =>
    Array.from({ length: TURNS }, (_, i) => {
      const turn = (i * 2 * Math.PI) / TURNS;
      return placeAt(
        now.x + step * Math.cos(turn),
        now.y + step * Math.sin(turn),
        size,
      );
    }),
  ).filter((place) => reaches(place, size));
}
/** The side of its point a label's middle lies on, however far. */
function sideOf({ x, y }: LabelPlace, { width, height }: LabelSize) {
  const across = (x + width / 2) * (height + 2 * LABEL_GAP),
    down = (y + height / 2) * (width + 2 * LABEL_GAP);
  return Math.abs(down) > Math.abs(across)
    ? down > 0
      ? 'below'
      : 'above'
    : across > 0
      ? 'right'
      : 'left';
}

/** One place of one label on the map. */
interface Option {
  place: LabelPlace;
  box: Box;
  line: Line;
  /** What choosing it costs: how far the label goes, or its line's length. */
  cost: number;
  /** The place the label has already. */
  kept: boolean;
}
/** Whether two labels, with their lines, keep out of each other's way. */
const apart = (a: Option, b: Option) =>
  !touches(a.kept && b.kept ? a.box : grown(a.box, ROOM), b.box) &&
  !enters(a.line, b.box) &&
  !enters(b.line, a.box) &&
  (apartBy(a.line.from, b.line.from) <= SAME_POINT || !cross(a.line, b.line));

/**
 * One option for each label, all apart, for the least cost; null when no
 * set of them is. `options` come cheapest first. Exact: what is left out can
 * only cost more or touch a label already chosen.
 */
function cheapestSet(options: Option[][]): Option[] | null {
  // For each option, which ones of a later label it leaves free: one bit each.
  const all = options.map((list) => bits(list.length, () => true));
  const free = options.map((list) =>
    list.map((): (Uint32Array | undefined)[] => []),
  );
  const freeBeside = (label: number, option: number, other: number) =>
    (free[label][option][other] ??= bits(options[other].length, (i) =>
      apart(options[label][option], options[other][i]),
    ));
  let best: number[] | null = null,
    cheapest = Infinity;
  const search = (chosen: number[], cost: number, left: Uint32Array[]) => {
    const label = chosen.length;
    if (label === options.length) {
      best = chosen;
      cheapest = cost;
      return;
    }
    /** The least the labels after this one can cost. */
    const least = (sets: Uint32Array[]) =>
      sets.reduce(
        (sum, set, i) =>
          i > label ? sum + (options[i][next(set, 0)]?.cost ?? Infinity) : sum,
        cost,
      );
    const others = least(left);
    for (
      let i = next(left[label], 0);
      i < options[label].length;
      i = next(left[label], i + 1)
    ) {
      const mine = options[label][i].cost;
      if (others + mine >= cheapest) return;
      const rest = left.map((set, other) =>
        other > label ? both(set, freeBeside(label, i, other)) : set,
      );
      if (least(rest) + mine < cheapest)
        search([...chosen, i], cost + mine, rest);
    }
  };
  search([], 0, all);
  return (
    (best as number[] | null)?.map((i, label) => options[label][i]) ?? null
  );
}
/** A set of numbers below `size`, one bit each. */
function bits(size: number, has: (i: number) => boolean): Uint32Array {
  const set = new Uint32Array(Math.ceil(size / 32) + 1);
  for (let i = 0; i < size; i++) if (has(i)) set[i >> 5] |= 1 << (i & 31);
  return set;
}
const both = (a: Uint32Array, b: Uint32Array) =>
  a.map((word, i) => word & b[i]);
/** The first number of a set from `from` on, or Infinity. */
function next(set: Uint32Array, from: number): number {
  for (let word = from >> 5; word < set.length; word++) {
    const rest =
      word === from >> 5 ? set[word] & (-1 << (from & 31)) : set[word];
    if (rest) return word * 32 + 31 - Math.clz32(rest & -rest);
  }
  return Infinity;
}

/**
 * The place of each label, or null for one whose point is off the map or
 * under the interface. `covers` is the interface over the map and `marks`
 * what else the track shows (its start and end), both in map pixels. Labels
 * that have a place move only when something reaches one of them, as few of
 * them and as little as can be; the first places are those with the shortest
 * lines.
 */
export const placeLabels = (
  ...args: Parameters<typeof clearPlaces>
): (LabelPlace | null)[] => placesFrom(args, true)!;
/** The same, or null when no places are clear for all of them together. */
export const clearPlaces = (
  labels: MapLabel[],
  size: LabelSize,
  covers: Box[],
  marks: Box[],
): (LabelPlace | null)[] | null =>
  placesFrom([labels, size, covers, marks], false);

function placesFrom(
  [labels, { width, height }, covers, marks]: Parameters<typeof clearPlaces>,
  /** Where none are clear, those that cover least. */
  orLeast: boolean,
): (LabelPlace | null)[] | null {
  const map = { left: 0, top: 0, right: width, bottom: height };
  const shown = labels.filter(
    ({ point }) => holds(map, point) && !covers.some((c) => holds(c, point)),
  );
  const option = (
    { point, ...size }: MapLabel,
    place: LabelPlace,
    cost: number,
    kept = false,
  ): Option => {
    const left = point.x + place.x,
      top = point.y + place.y;
    return {
      place,
      box: { left, top, right: left + size.width, bottom: top + size.height },
      line: {
        from: point,
        to: { x: point.x + place.end.x, y: point.y + place.end.y },
      },
      cost,
      kept,
    };
  };
  /**
   * What each label keeps off, besides the interface and the others: every
   * other point's ring, however near, also one that shows in part at an edge
   * with its label hidden. Its own is within its gap.
   */
  const around = shown.map((label) => [
    ...marks,
    ...labels
      .filter((other) => other !== label)
      .map((other) => squareAt(other.point, RING)),
  ]);
  const inside = ({ box }: Option) =>
    box.left >= 0 && box.top >= 0 && box.right <= width && box.bottom <= height;
  const clear = (o: Option, own: Box[], room: number) => {
    const box = o.kept ? o.box : grown(o.box, room);
    return (
      inside(o) &&
      ![...covers, ...own].some((other) => touches(box, other)) &&
      // A pointer never leaves the gap beside the point; a line does.
      (!!o.place.side ||
        !own.some((mark) => !holds(mark, o.line.from) && enters(o.line, mark)))
    );
  };

  const kept = shown.map((label, i) => {
    const o = label.now && option(label, label.now, 0, true);
    return o && clear(o, around[i], 0) ? o : null;
  });
  const places = (chosen: (Option | null)[]) =>
    labels.map((label) => chosen[shown.indexOf(label)]?.place ?? null);
  // Nothing reached a label: nearly every frame of a movement.
  if (
    kept.every(
      (o, i) => o && kept.slice(0, i).every((other) => apart(o, other!)),
    )
  )
    return places(kept);

  const all = shown.map((label) => {
    const { now } = label;
    if (!now)
      // The shortest line, then the side preferred.
      return placesFor(label).map((place, rank) =>
        option(
          label,
          place,
          Math.hypot(place.end.x, place.end.y) + rank / 1000,
        ),
      );
    return [...placesNear(now, label), ...placesFor(label)].map((place) =>
      option(
        label,
        place,
        MOVED +
          apartBy(place, now) +
          (sideOf(place, label) === sideOf(now, label) ? 0 : OTHER_SIDE),
      ),
    );
  });
  for (const room of [ROOM, 0]) {
    const chosen = cheapestSet(
      all.map((options, i) => {
        const open = options
          .filter((o) => clear(o, around[i], room))
          .sort((a, b) => a.cost - b.cost);
        return kept[i] ? [kept[i], ...open] : open;
      }),
    );
    if (chosen) return places(chosen);
  }
  if (!orLeast) return null;
  // No place is clear for all: each in turn takes the one that covers least.
  const least: Option[] = [];
  shown.forEach((label, i) => {
    const covered = (o: Option) =>
      [...covers, ...around[i], ...least.map(({ box }) => box)].reduce(
        (sum, box) => sum + shared(o.box, box),
        inside(o) ? 0 : width * height,
      );
    const options = label.now
      ? [option(label, label.now, 0, true), ...all[i]]
      : all[i];
    least.push(options.reduce((a, b) => (covered(b) < covered(a) ? b : a)));
  });
  return places(least);
}

/**
 * The labels' places as if none had one yet, when that makes their lines
 * shorter in total by more than `by` px; null when it does not. During a
 * movement labels move only when something reaches them, so this is for its
 * start and for a view that changed at once.
 */
export function shorterPlaces(
  labels: MapLabel[],
  by: number,
  ...around: [LabelSize, Box[], Box[]]
): (LabelPlace | null)[] | null {
  const length = (places: (LabelPlace | null)[]) =>
    places.reduce((sum, p) => sum + (p ? Math.hypot(p.end.x, p.end.y) : 0), 0);
  const lines = length(placeLabels(labels, ...around));
  const fresh = placeLabels(
    labels.map((label) => ({ ...label, now: null })),
    ...around,
  );
  return lines - length(fresh) > by ? fresh : null;
}
