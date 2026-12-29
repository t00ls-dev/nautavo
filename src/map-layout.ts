import type { CrossingKind } from './crossings';
import {
  clearPlaces,
  placeLabels,
  shared,
  squareAt,
  touches,
  type LabelPlace,
  type MapLabel,
} from './label-places';
import type { Box, Pixel } from './planner-map';
import {
  collide,
  compareSeverity,
  COUNT_SIZE,
  MARKER_SIZE,
  OUTBOUND_ANCHOR,
  RETURN_ANCHOR,
  type ForecastRank,
} from './weather-clusters';

/**
 * How what marks the route stands on the map without one hiding another: the
 * points' pins, the forecasts, the highest and lowest points' labels and the
 * crossings. Every place asked about keeps its coordinate; what would cover
 * something else moves beside it, tied by a line, or is counted by the
 * nearest of its kind. No DOM here: map pixels in, places out.
 */

const grown = (box: Box, by: number): Box => ({
  left: box.left - by,
  top: box.top - by,
  right: box.right + by,
  bottom: box.bottom + by,
});
const distance = (a: Pixel, b: Pixel) => Math.hypot(a.x - b.x, a.y - b.y);
const holds = (box: Box, { x, y }: Pixel) =>
  x > box.left && x < box.right && y > box.top && y < box.bottom;

// The route's points.

/** A pin's circle, px: its radius, and its top and bottom above the tip. */
export const PIN_RADIUS = 15,
  PIN_TOP = 36;
const PIN_BOTTOM = 6;
/** Two pins may share so much of their edges, px: their numbers are whole. */
const PIN_SHARED = 3;
/** The farthest a point stands from the pin it shares, px. */
const GROUP_REACH = 44;
/** What parting takes besides, px, while the map moves: no pin flickers. */
const PARTING = 4;
/** Within it, px, a point is under its group's pin and needs no dot. */
export const DOT_FROM = 8;
/** Half of a dot: a group's other points, and the point of a label. */
const DOT = 6;

/** A point of the route on the map. */
export interface Pin {
  /** Where its tip is. */
  at: Pixel;
  number: number;
}
/** Points of the route that share one pin, or one alone. */
export interface PinGroup {
  /** Which of the pins, in the route's order. */
  members: number[];
  /** The one the pin stands on. */
  lead: number;
  label: string;
  width: number;
}
/**
 * What a shared pin says: "1 · 3" for two, "1–4" for a stretch of the route,
 * else the first and how many more, "6 +3".
 */
export function pinLabel(numbers: number[]): string {
  const [first] = numbers,
    last = numbers.at(-1)!;
  if (numbers.length === 1) return String(first);
  if (numbers.length === 2) return `${first} · ${last}`;
  return last - first === numbers.length - 1
    ? `${first}–${last}`
    : `${first} +${numbers.length - 1}`;
}
const pinBox = ({ x, y }: Pixel, width: number): Box => ({
  left: x - width / 2,
  top: y - PIN_TOP,
  right: x + width / 2,
  bottom: y - PIN_BOTTOM,
});

/**
 * The route's points by the pin they show in: those whose pins would cover
 * each other's number share one, the nearest first, while all of them stand
 * within reach of it. `alone` is one that keeps its own pin whatever it
 * covers, `before` the groups on screen while the map moves.
 */
export function groupPins(
  pins: Pin[],
  widthOf: (label: string) => number,
  alone: number | null = null,
  before: PinGroup[] = [],
): PinGroup[] {
  const tips = pins.map(({ at }) => at);
  const group = (members: number[]): PinGroup => {
    const middle = {
      x: members.reduce((sum, i) => sum + tips[i].x, 0) / members.length,
      y: members.reduce((sum, i) => sum + tips[i].y, 0) / members.length,
    };
    const nearest = (a: number, b: number) =>
      distance(tips[b], middle) < distance(tips[a], middle) ? b : a;
    const label = pinLabel(members.map((i) => pins[i].number));
    return {
      members,
      lead: members.length < 3 ? members[0] : members.reduce(nearest),
      label,
      width: members.length > 1 ? widthOf(label) : 2 * PIN_RADIUS,
    };
  };
  const together = (members: number[]) =>
    before.some((old) => members.every((i) => old.members.includes(i)));
  /** Whether two pins are over each other's number. */
  const hides = (a: PinGroup, b: PinGroup) => {
    const shared = together([...a.members, ...b.members])
      ? PIN_SHARED - PARTING
      : PIN_SHARED;
    const box = (g: PinGroup) => grown(pinBox(tips[g.lead], g.width), -shared);
    return touches(box(a), box(b));
  };
  const on = (g: PinGroup, lead: number): PinGroup => ({ ...g, lead });
  const within = ({ members, lead }: PinGroup, reach: number) =>
    members.every((i) => distance(tips[i], tips[lead]) <= reach);
  let groups = tips.flatMap((_, i) => (i === alone ? [] : [group([i])]));
  const apart = new Set<string>();
  for (;;) {
    let best: { a: PinGroup; b: PinGroup; key: string } | null = null,
      least = Infinity;
    for (const [i, a] of groups.entries())
      for (const b of groups.slice(i + 1)) {
        const far = distance(tips[a.lead], tips[b.lead]);
        if (far >= least) continue;
        const key = `${a.members.join()}|${b.members.join()}`;
        if (apart.has(key)) continue;
        if (!hides(a, b)) continue;
        best = { a, b, key };
        least = far;
      }
    if (!best) break;
    const { a, b, key } = best;
    const members = [...a.members, ...b.members].sort((x, y) => x - y),
      joined = group(members),
      reach = GROUP_REACH + (together(members) ? PARTING : 0);
    const rest = groups.filter((g) => g !== a && g !== b);
    if (within(joined, reach)) {
      groups = [...rest, joined];
      continue;
    }
    // Too far to share one: each on another of its points, if that parts
    // them; if nothing does, one pin a little farther.
    const parted = a.members
      .flatMap((p) => b.members.map((q) => [on(a, p), on(b, q)] as const))
      .find(
        ([p, q]) =>
          within(p, reach) &&
          within(q, reach) &&
          !hides(p, q) &&
          rest.every((g) => !hides(p, g) && !hides(q, g)),
      );
    if (parted) groups = [...rest, ...parted];
    else if (within(joined, 2 * GROUP_REACH)) groups = [...rest, joined];
    else apart.add(key);
  }
  if (alone !== null) groups.push(group([alone]));
  return groups.sort((a, b) => a.members[0] - b.members[0]);
}
/** The points of a group that show beside its pin, each a dot. */
export const dotsOf = ({ members, lead }: PinGroup, pins: Pin[]): number[] =>
  members.filter((i) => distance(pins[i].at, pins[lead].at) > DOT_FROM);

// The forecasts.

export interface Forecast extends ForecastRank {
  /** Its place on the route. */
  at: Pixel;
}
/** The corner of the symbol its "+N" is on, `low` beside the symbol. */
interface CountPlace {
  left: boolean;
  low: boolean;
}
export interface ForecastPlace {
  /** Its marker's top left corner, px from its place on the route. */
  x: number;
  y: number;
  /** The forecasts it stands for, itself first. */
  members: number[];
  count: CountPlace;
}
/** Every side of its place a marker is tried on, in order of preference. */
const SIDES: Pixel[] = (
  [
    // On the point, to the right and to the left (a return's own side).
    OUTBOUND_ANCHOR,
    RETURN_ANCHOR,
    // Beside a wide pin.
    [-12, 40],
    [80, 40],
    // Under and over it, then at its corners.
    [34, -8],
    [34, 94],
    [-14, 14],
    [82, 14],
    [-14, 66],
    [82, 66],
  ] as [number, number][]
).map(([x, y]) => ({ x: -x, y: -y }));
const UNDER_OR_OVER = [4, 5];
const COUNTS: CountPlace[] = [
  { left: false, low: false },
  { left: true, low: false },
  { left: false, low: true },
  { left: true, low: true },
];
const [WIDTH, HEIGHT] = MARKER_SIZE;
/** Its symbol, a circle this wide in the middle of its top. */
const SYMBOL = 36;
/** Its wind, across its foot. */
const WIND_TOP = 34;
/** Room it keeps from the map's edges, px. */
const EDGE = 2;

/** What a marker with its corner at `x`, `y` draws, without its count. */
const symbolAt = ({ x, y }: Pixel): Box => ({
  left: x + (WIDTH - SYMBOL) / 2,
  top: y,
  right: x + (WIDTH + SYMBOL) / 2,
  bottom: y + SYMBOL,
});
const windAt = ({ x, y }: Pixel): Box => ({
  left: x,
  top: y + WIND_TOP,
  right: x + WIDTH,
  bottom: y + HEIGHT,
});
const wholeAt = ({ x, y }: Pixel): Box => ({
  left: x,
  top: y,
  right: x + WIDTH,
  bottom: y + HEIGHT,
});
const countAt = ({ x, y }: Pixel, { left, low }: CountPlace): Box => {
  const from = left ? x : x + WIDTH - COUNT_SIZE.width,
    top = y + (low ? COUNT_SIZE.low : -COUNT_SIZE.rise);
  return {
    left: from,
    top,
    right: from + COUNT_SIZE.width,
    bottom: top + COUNT_SIZE.height,
  };
};

interface Stage {
  width: number;
  height: number;
  /** The interface over the map. */
  covers: Box[];
}
const inMap = (box: Box, { width, height }: Stage, edge = 0) =>
  box.left >= edge &&
  box.top >= edge &&
  box.right <= width - edge &&
  box.bottom <= height - edge;
/** Whether a place shows: on the map and not under the interface. */
const shows = (at: Pixel, stage: Stage) =>
  holds({ left: 0, top: 0, right: stage.width, bottom: stage.height }, at) &&
  !stage.covers.some((cover) => holds(cover, at));

/** The order places are given in: alerts, then points, then the worst. */
const byImportance =
  (forecasts: Forecast[], first: number | null) => (a: number, b: number) => {
    const [p, q] = [forecasts[a], forecasts[b]];
    return (
      Number(b === first) - Number(a === first) ||
      (p.severity || q.severity ? compareSeverity(q, p) : 0) ||
      Number(q.point) - Number(p.point) ||
      compareSeverity(q, p) ||
      a - b
    );
  };

/**
 * Where each forecast stands: on the side of its place that is clear, or null
 * when it has none and the nearest one shown counts it. `solid` is what it
 * never covers. `first` is one that has to show, `before` where each stands
 * while the map moves.
 */
export function placeForecasts(
  forecasts: Forecast[],
  stage: Stage,
  solid: Box[],
  first: number | null = null,
  before: (Pixel | null)[] = [],
): (ForecastPlace | null)[] {
  const places: (ForecastPlace | null)[] = forecasts.map(() => null);
  const corner = (i: number, { x, y }: Pixel): Pixel => ({
    x: forecasts[i].at.x + x,
    y: forecasts[i].at.y + y,
  });
  const item = (i: number, side: Pixel) => ({
    pass: forecasts[i].pass,
    box: wholeAt(corner(i, side)),
  });
  const shown: number[] = [];
  /** The side that covers the least of what it never should. */
  const leastSide = (i: number): Pixel => {
    const covered = (side: Pixel) => {
      const at = corner(i, side);
      return (
        [...stage.covers, ...solid].reduce(
          (sum, box) =>
            sum + shared(box, symbolAt(at)) + shared(box, windAt(at)),
          0,
        ) + (inMap(wholeAt(at), stage) ? 0 : stage.width * stage.height)
      );
    };
    return sidesOf(i).reduce((a, b) => (covered(b) < covered(a) ? b : a));
  };
  const clear = (i: number, side: Pixel) => {
    const at = corner(i, side),
      parts = [symbolAt(at), windAt(at)];
    // The room of a count too: it may come later.
    const whole = { ...wholeAt(at), top: at.y - COUNT_SIZE.rise };
    return (
      inMap(whole, stage, EDGE) &&
      !stage.covers.some((cover) => touches(cover, whole)) &&
      !solid.some((box) => parts.some((part) => touches(box, part))) &&
      !shown.some((j) => collide(item(i, side), item(j, places[j]!)))
    );
  };
  const sidesOf = (i: number): Pixel[] => {
    const { at, pass } = forecasts[i];
    const [right, left, ...others] = SIDES.map((side, n) =>
      UNDER_OR_OVER.includes(n)
        ? // Slid along the map's edge.
          {
            ...side,
            x:
              Math.min(
                stage.width - WIDTH - EDGE,
                Math.max(EDGE, at.x + side.x),
              ) - at.x,
          }
        : side,
    );
    const now = before[i];
    return [
      ...(now ? [now] : []),
      ...(pass === 'return' ? [left, right] : [right, left]),
      ...others,
    ];
  };
  const place = (i: number, { x, y }: Pixel) => {
    places[i] = { x, y, members: [i], count: COUNTS[0] };
    shown.push(i);
  };
  const view = { left: 0, top: 0, right: stage.width, bottom: stage.height };
  /** Wholly out of the map or under one part of the interface. */
  const hidden = (box: Box) =>
    !touches(box, view) ||
    stage.covers.some(
      (cover) =>
        box.left >= cover.left &&
        box.right <= cover.right &&
        box.top >= cover.top &&
        box.bottom <= cover.bottom,
    );
  const all = forecasts.map((_, i) => i).sort(byImportance(forecasts, first));
  const waiting: number[] = [];
  for (const i of all) {
    const must = i === first && holds(view, forecasts[i].at);
    if (shows(forecasts[i].at, stage) || must) {
      const side =
        sidesOf(i).find((side) => clear(i, side)) ?? (must && leastSide(i));
      if (side) place(i, side);
      else waiting.push(i);
    } else {
      // Its place is out of view: its marker is with it, wholly. Under a small
      // control, which hides none, another counts it.
      const side = sidesOf(i).find((side) => hidden(wholeAt(corner(i, side))));
      if (side) places[i] = { ...side, members: [i], count: COUNTS[0] };
      else if (holds(view, forecasts[i].at)) waiting.push(i);
    }
  }
  /** Those of them in view: the one that has to show may be under a panel. */
  const seen = () =>
    shown.filter((i) => !hidden(wholeAt(corner(i, places[i]!))));
  // Nowhere is clear: the most important one shows all the same, where it
  // covers least.
  if (waiting.length && !seen().length) {
    const i = waiting.shift()!;
    place(i, leastSide(i));
  }
  const countPlaces = new Map(
    shown.map((i) => {
      const at = corner(i, places[i]!);
      const others = [
        ...stage.covers,
        ...solid,
        ...shown.flatMap((j) => {
          const other = corner(j, places[j]!);
          return j === i ? [] : [symbolAt(other), windAt(other)];
        }),
      ];
      // Away from the point first, where its line of sight to it stays free.
      const left = places[i]!.x + WIDTH / 2 < 0;
      const found = [...COUNTS]
        .sort(
          (a, b) =>
            Number(a.low) - Number(b.low) ||
            Number(b.left === left) - Number(a.left === left),
        )
        .find(
          (count) => !others.some((box) => touches(box, countAt(at, count))),
        );
      return [i, found ?? null];
    }),
  );
  for (const i of waiting) {
    const near = (a: number, b: number) =>
      distance(forecasts[a].at, forecasts[i].at) -
      distance(forecasts[b].at, forecasts[i].at);
    const inView = seen(),
      hosts = (inView.length ? inView : [...shown]).sort(near);
    const host = hosts.find((j) => countPlaces.get(j)) ?? hosts[0];
    places[host]!.members.push(i);
    places[host]!.count = countPlaces.get(host) ?? COUNTS[0];
  }
  return places;
}
/** What the shown forecasts draw, their counts included. */
const forecastBoxes = (
  forecasts: Forecast[],
  places: (ForecastPlace | null)[],
): Box[] =>
  places.flatMap((place, i) => {
    if (!place) return [];
    const at = {
      x: forecasts[i].at.x + place.x,
      y: forecasts[i].at.y + place.y,
    };
    return [
      symbolAt(at),
      windAt(at),
      ...(place.members.length > 1 ? [countAt(at, place.count)] : []),
    ];
  });

// The highest and lowest points.

/** The step a line is followed by, px. */
const LINE_STEP = 4;
/** Each label's place, clear of `solid` or over the least of it. */
const placeLeast = (labels: MapLabel[], stage: Stage, solid: Box[]) =>
  placeLabels(labels, stage, stage.covers, solid);
/**
 * Each label's place, itself and its line clear of `solid`, or null for one
 * that has none beside those before it: its value is with the profile, and
 * half a label says nothing.
 */
function placeClear(
  labels: MapLabel[],
  stage: Stage,
  solid: Box[],
): (LabelPlace | null)[] {
  const clear = (some: MapLabel[]) =>
    clearPlaces(some, stage, stage.covers, [
      ...solid,
      ...labels
        .filter((label) => !some.includes(label))
        .map(({ point }) => squareAt(point, 2 * DOT)),
    ]);
  const together = clear(labels);
  if (together) return together;
  let kept: MapLabel[] = [],
    places: (LabelPlace | null)[] = [];
  for (const label of labels) {
    const found = clear([...kept, label]);
    if (!found) continue;
    kept = [...kept, label];
    places = found;
  }
  return labels.map((label) => places[kept.indexOf(label)] ?? null);
}
/** What a line from a place to its label or mark takes, as small boxes. */
function lineBoxes(from: Pixel, end: Pixel): Box[] {
  const steps = Math.ceil(Math.hypot(end.x, end.y) / LINE_STEP);
  return Array.from({ length: steps }, (_, i) =>
    squareAt(
      {
        x: from.x + (end.x * i) / steps,
        y: from.y + (end.y * i) / steps,
      },
      LINE_STEP,
    ),
  );
}

// The crossings.

export interface CrossingMark {
  kind: CrossingKind;
  at: Pixel;
}
export interface CrossingPlace {
  /** The marker's middle, px from its place on the route. */
  x: number;
  y: number;
  /** The end of the line to that place, or null on the place itself. */
  end: Pixel | null;
  /** The crossings it stands for, itself first. */
  members: number[];
  /** Where its box is beside its place, to keep it there as the map moves. */
  place: LabelPlace | null;
}
/** The kind that shows for those together: what may stop a journey first. */
const CROSSING_RANK: CrossingKind[] = [
  'border',
  'toll',
  'ferry',
  'tunnel',
  'gate',
  'bridge',
];
/** Half a crossing's mark, px, and how far its count goes past it. */
const CROSSING_RADIUS = 15,
  CROSSING_COUNT = 9;
/** Nearer than this, px, two marks are one. */
export const CROSSING_APART = 38;
/** The longest line of a mark to its place, px; farther, another counts it. */
const CROSSING_LINE = 46;

const ON_PLACE = { x: 0, y: 0, end: null, place: null };

/**
 * Where each crossing's mark stands: those together as one, on its place or
 * beside it, off `solid`; null for those another counts.
 */
export function placeCrossings(
  marks: CrossingMark[],
  stage: Stage,
  solid: Box[],
  before: (CrossingPlace | null)[] = [],
): (CrossingPlace | null)[] {
  const places: (CrossingPlace | null)[] = marks.map(() => null);
  const rank = (i: number) => CROSSING_RANK.indexOf(marks[i].kind);
  // Each joins the first of the leads near it, by their rank, then the route.
  const sets: number[][] = [];
  for (const i of marks
    .map((_, i) => i)
    .sort((a, b) => rank(a) - rank(b) || a - b)) {
    const { at } = marks[i];
    if (!shows(at, stage)) {
      places[i] = { ...ON_PLACE, members: [i] };
      continue;
    }
    const near = sets
      .filter(([lead]) => distance(marks[lead].at, at) < CROSSING_APART)
      .sort(
        (a, b) => distance(marks[a[0]].at, at) - distance(marks[b[0]].at, at),
      );
    if (near.length) near[0].push(i);
    else sets.push([i]);
  }
  const boxAt = ({ x, y }: Pixel, members: number[]): Box => {
    const count = members.length > 1 ? CROSSING_COUNT : 0;
    return {
      left: x - CROSSING_RADIUS,
      top: y - CROSSING_RADIUS - count,
      right: x + CROSSING_RADIUS + count,
      bottom: y + CROSSING_RADIUS,
    };
  };
  /** What each set drawn takes. */
  const taken = new Map<number, Box[]>();
  const middleOf = (lead: number): Pixel => ({
    x: marks[lead].at.x + places[lead]!.x,
    y: marks[lead].at.y + places[lead]!.y,
  });
  const fixed = [...stage.covers, ...solid];
  const clear = (box: Box, own: number) => {
    const inner = grown(box, -PIN_SHARED);
    const over = (other: Box) => touches(other, inner);
    return (
      inMap(box, stage) &&
      !fixed.some(over) &&
      ![...taken].some(([lead, boxes]) => lead !== own && boxes.some(over))
    );
  };
  /** Puts a set on its place, if that is clear. */
  const onPlace = (members: number[]): boolean => {
    const [lead] = members,
      box = boxAt(marks[lead].at, members);
    if (!clear(box, lead)) return false;
    places[lead] = { ...ON_PLACE, members };
    taken.set(lead, [box]);
    return true;
  };
  /** Puts it beside its place, on a line no longer than `line`. */
  const beside = (
    members: number[],
    line = CROSSING_LINE,
    put = placeClear,
  ): boolean => {
    const [lead] = members,
      { at } = marks[lead],
      whole = boxAt({ x: 0, y: 0 }, members);
    const others = [...taken].flatMap(([own, boxes]) =>
      own === lead ? [] : boxes,
    );
    const [place] = put(
      [
        {
          point: at,
          width: whole.right - whole.left,
          height: whole.bottom - whole.top,
          now: before[lead]?.place ?? null,
        },
      ],
      stage,
      [...solid, ...others],
    );
    if (!place || Math.hypot(place.end.x, place.end.y) > line) return false;
    const middle = { x: place.x - whole.left, y: place.y - whole.top };
    places[lead] = { ...middle, end: place.end, members, place };
    taken.set(lead, [
      boxAt(middleOf(lead), members),
      squareAt(at, 2 * DOT),
      ...lineBoxes(at, place.end),
    ]);
    return true;
  };
  const crowded = sets
    .filter((members) => !onPlace(members))
    .filter((members) => !beside(members));
  // With no room near its place, the nearest that has room for it counts it.
  for (const members of crowded) {
    const { at } = marks[members[0]];
    const hosts = [...taken.keys()].sort(
      (a, b) => distance(marks[a].at, at) - distance(marks[b].at, at),
    );
    const joins = (lead: number): boolean => {
      const place = places[lead]!,
        all = [...place.members, ...members],
        box = boxAt(middleOf(lead), all);
      if (place.members.length < 2 && !clear(box, lead))
        return onPlace(all) || beside(all);
      place.members = all;
      taken.set(lead, [box, ...taken.get(lead)!.slice(1)]);
      return true;
    };
    if (hosts.some(joins)) continue;
    // The whole map around it is taken: on a longer line, or over something.
    const [host] = hosts,
      all = [...(places[host]?.members ?? []), ...members];
    if (beside(all, Infinity) || beside(all, Infinity, placeLeast)) continue;
    places[all[0]] = { ...(places[host] ?? ON_PLACE), members: all };
  }
  return places;
}

// All of them.

export interface Scene extends Stage {
  points: Pin[];
  /** The point that keeps its own pin, chosen in a group's list. */
  alone: number | null;
  widthOf: (label: string) => number;
  forecasts: Forecast[];
  /** The forecast that has to show. */
  wanted: number | null;
  labels: MapLabel[];
  crossings: CrossingMark[];
  /** Small marks at places asked about, which nothing here covers. */
  marks: Box[];
}
export interface Layout {
  pins: PinGroup[];
  forecasts: (ForecastPlace | null)[];
  labels: (LabelPlace | null)[];
  crossings: (CrossingPlace | null)[];
  /** The labels were placed before the forecasts. */
  labelsFirst: boolean;
}
/**
 * What leaving out costs, to choose who is placed first: a label with no
 * place is gone from the map, a forecast is counted by another.
 */
const LABEL_LOST = 2,
  FORECAST_LOST = 1;

/**
 * Places everything at once: the pins, then the forecasts and the labels, in
 * the order that leaves the least out, then the crossings around them. While
 * the map moves, `before` is the layout on screen: what is still clear stays
 * as it is.
 */
export function layOut(scene: Scene, before: Layout | null = null): Layout {
  const { labels, forecasts, crossings } = scene;
  const pins = groupPins(
    scene.points,
    scene.widthOf,
    scene.alone,
    before?.pins,
  );
  const points = pins.flatMap((group) => [
    pinBox(scene.points[group.lead].at, group.width),
    ...dotsOf(group, scene.points).map((i) =>
      squareAt(scene.points[i].at, 2 * DOT),
    ),
  ]);
  const rings = labels.map(({ point }) => squareAt(point, 2 * DOT));
  /** The labels placed, with their lines. */
  const labelBoxes = (places: (LabelPlace | null)[]): Box[] =>
    places.flatMap((place, i) => {
      if (!place) return [];
      const { point, width, height } = labels[i],
        left = point.x + place.x,
        top = point.y + place.y;
      return [
        { left, top, right: left + width, bottom: top + height },
        ...lineBoxes(point, place.end),
      ];
    });
  const attempt = (labelsFirst: boolean) => {
    // A line may leave from under a pin's edge, never over its number.
    const around = [
      ...points,
      ...points.map((box) => grown(box, -PIN_SHARED)),
      ...scene.marks,
    ];
    const placeAll = (sky: Box[]) =>
      placeClear(labels, scene, [...around, ...sky]);
    let places = labelsFirst ? placeAll([]) : [];
    const sky = placeForecasts(
      forecasts,
      scene,
      [
        // A pin's edge may be touched: its number is well inside.
        ...points.map((box) => grown(box, -2)),
        ...scene.marks,
        ...rings,
        ...labelBoxes(places),
      ],
      scene.wanted,
      before?.forecasts,
    );
    const drawn = forecastBoxes(forecasts, sky);
    // A count with no room of its own may stand over a label placed first.
    if (
      !labelsFirst ||
      labelBoxes(places).some((box) => drawn.some((o) => touches(box, o)))
    )
      places = placeAll(drawn);
    const lost =
      LABEL_LOST *
        labels.filter((l, i) => !places[i] && shows(l.point, scene)).length +
      FORECAST_LOST * sky.filter((place) => !place).length;
    return { labelsFirst, sky, drawn, places, lost };
  };
  let best = attempt(before?.labelsFirst ?? false);
  if (!before && labels.length && forecasts.length && best.lost) {
    const other = attempt(true);
    if (other.lost < best.lost) best = other;
  }
  return {
    pins,
    forecasts: best.sky,
    labels: best.places,
    labelsFirst: best.labelsFirst,
    crossings: placeCrossings(
      crossings,
      scene,
      [
        ...points,
        ...best.drawn,
        ...rings,
        ...labelBoxes(best.places),
        ...scene.marks,
      ],
      before?.crossings,
    ),
  };
}
