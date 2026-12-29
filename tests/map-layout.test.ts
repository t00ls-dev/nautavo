import { describe, expect, it } from 'vitest';
import type { MapLabel } from '../src/label-places';
import {
  groupPins,
  layOut,
  pinLabel,
  placeCrossings,
  placeForecasts,
  type Forecast,
  type Layout,
  type Scene,
} from '../src/map-layout';
import type { Box } from '../src/planner-map';
import { random as seeded } from './random';

const MAP = { width: 390, height: 844 };
const WIDE = { ...MAP, covers: [] };
const at = (x: number, y = 400) => ({ x, y });
const pins = (...places: [number, number?][]) =>
  places.map(([x, y], i) => ({ at: at(x, y), number: i + 1 }));
const widthOf = (label: string) => 24 + 7 * label.length;
const labels = (...args: Parameters<typeof groupPins>) =>
  groupPins(...args).map(({ label }) => label);
const forecast = (x: number, extra: Partial<Forecast> = {}): Forecast => ({
  at: at(x),
  severity: 0,
  condition: 'weather-sun',
  headwind: false,
  wind: 10,
  point: false,
  ...extra,
});
const touch = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

describe('pinLabel', () => {
  it('names a pair, a stretch, or the first and how many more', () => {
    expect(pinLabel([7])).toBe('7');
    expect(pinLabel([1, 3])).toBe('1 · 3');
    expect(pinLabel([1, 2, 3, 4])).toBe('1–4');
    expect(pinLabel([6, 8, 9, 12])).toBe('6 +3');
  });
});

describe('groupPins', () => {
  it('joins only pins that would hide a number', () => {
    expect(labels(pins([100], [125]), widthOf)).toEqual(['1', '2']);
    expect(labels(pins([100], [120]), widthOf)).toEqual(['1 · 2']);
    // One above the other: the lower pin's circle is over the higher's tip.
    expect(labels(pins([100, 400], [100, 426]), widthOf)).toEqual(['1', '2']);
  });
  it('stands on the first of two and on the middle one of more', () => {
    const [pair] = groupPins(pins([200], [100], [200]), widthOf);
    expect(pair).toMatchObject({ members: [0, 2], lead: 0, label: '1 · 3' });
    const [three] = groupPins(pins([100], [118], [136]), widthOf);
    expect(three).toMatchObject({ members: [0, 1, 2], lead: 1, label: '1–3' });
  });
  it('keeps every point within reach of the pin it shares', () => {
    const row = pins(
      ...Array.from({ length: 20 }, (_, i): [number] => [20 + i * 15]),
    );
    const groups = groupPins(row, widthOf);
    expect(groups.length).toBeGreaterThan(2);
    for (const { members, lead } of groups)
      for (const i of members)
        expect(Math.abs(row[i].at.x - row[lead].at.x)).toBeLessThanOrEqual(44);
    expect(groups.flatMap(({ members }) => members)).toHaveLength(20);
  });
  it('leaves the chosen point its own pin', () => {
    const three = pins([100], [100], [100]);
    expect(labels(three, widthOf, 0)).toEqual(['1', '2 · 3']);
    expect(labels(three.slice(0, 2), widthOf, 1)).toEqual(['1', '2']);
  });
  it('uses the numbers of the route, not of the pins on the map', () => {
    const [first, , third] = pins([100], [100], [100]);
    expect(labels([first, third], widthOf)).toEqual(['1 · 3']);
  });
  it('parts a moving pair only with room to spare', () => {
    const near = groupPins(pins([100], [120]), widthOf);
    const wider = pins([100], [126]);
    expect(labels(wider, widthOf)).toEqual(['1', '2']);
    expect(labels(wider, widthOf, null, near)).toEqual(['1 · 2']);
    expect(labels(pins([100], [140]), widthOf, null, near)).toEqual(['1', '2']);
  });
});

describe('placeForecasts', () => {
  const pin = (x: number): Box => ({
    left: x - 13,
    top: 366,
    right: x + 13,
    bottom: 392,
  });
  it('hangs outbound right and return left of a point they share', () => {
    const places = placeForecasts(
      [
        forecast(200, { pass: 'outbound', point: true }),
        forecast(200, { pass: 'return', point: true }),
      ],
      WIDE,
      [pin(200)],
    );
    expect(places.map((p) => p?.x)).toEqual([-2, -66]);
    expect(places.map((p) => p?.members)).toEqual([[0], [1]]);
  });
  it('takes another side where a pin stands on its own', () => {
    const [place] = placeForecasts([forecast(200)], WIDE, [pin(200), pin(235)]);
    expect(place!.x).toBeLessThan(-30);
  });
  it('counts one without room in the nearest shown, alerts first', () => {
    const crowd = Array.from({ length: 14 }, () => forecast(200));
    crowd[9] = forecast(200, { severity: 2, condition: 'weather-rain' });
    crowd[11] = forecast(200, { severity: 3, condition: 'weather-hail' });
    const places = placeForecasts(crowd, WIDE, []);
    expect(places[11]).toMatchObject({ x: -2, y: -40 });
    expect(places[9]).not.toBeNull();
    const counted = places.flatMap((place) => place?.members ?? []);
    expect(counted.sort((a, b) => a - b)).toEqual(crowd.map((_, i) => i));
    expect(places.some((place) => !place)).toBe(true);
  });
  it('shows the one looked for whatever else is there', () => {
    const crowd = Array.from({ length: 14 }, () =>
      forecast(200, { severity: 1 }),
    );
    expect(placeForecasts(crowd, WIDE, [])[13]).toBeNull();
    expect(placeForecasts(crowd, WIDE, [], 13)[13]).not.toBeNull();
  });
  it('shows the one looked for on a place with no clear side', () => {
    const all = { left: 0, top: 0, right: 390, bottom: 520 };
    const under = forecast(200),
      other = { ...forecast(200), at: at(200, 650) };
    const [wanted, shown] = placeForecasts(
      [under, other],
      { ...MAP, covers: [all] },
      [],
      0,
    );
    expect(wanted!.members).toEqual([0]);
    expect(shown!.members).toEqual([1]);
  });
  it('counts one whose place is under a small control', () => {
    const button = { left: 180, top: 380, right: 224, bottom: 424 };
    const [under, shown] = placeForecasts(
      [forecast(200), forecast(80)],
      { ...MAP, covers: [button] },
      [],
    );
    expect(under).toBeNull();
    expect(shown!.members).toEqual([1, 0]);
  });
  it('counts none in one under a panel', () => {
    const sheet = { left: 0, top: 600, right: 390, bottom: 844 },
      wall = { left: 0, top: 0, right: 390, bottom: 844 };
    const places = placeForecasts(
      [{ ...forecast(200), at: at(200, 720) }, forecast(200)],
      { ...MAP, covers: [sheet] },
      [wall],
      0,
    );
    expect(places.map((place) => place?.members)).toEqual([[0], [1]]);
  });
  it('leaves what is under the interface out of the counts', () => {
    const sheet = { left: 0, top: 420, right: 390, bottom: 844 };
    const under = { ...forecast(200), at: at(200, 600) };
    const edge = { ...forecast(200), at: at(200, 425) };
    const [shown, , hidden] = placeForecasts(
      [forecast(100), under, edge],
      { ...MAP, covers: [sheet] },
      [],
    );
    expect(shown!.members).toEqual([0]);
    // Wholly under it, where the keyboard still finds it.
    expect(425 + hidden!.y).toBeGreaterThanOrEqual(420);
    expect(hidden!.members).toEqual([2]);
  });
});

describe('placeCrossings', () => {
  it('stands as the kind that matters most, counting the others', () => {
    const places = placeCrossings(
      [
        { kind: 'gate', at: at(100) },
        { kind: 'toll', at: at(110) },
        { kind: 'tunnel', at: at(120) },
        { kind: 'ferry', at: at(300) },
      ],
      WIDE,
      [],
    );
    expect(places.map((place) => place?.members)).toEqual([
      undefined,
      [1, 2, 0],
      undefined,
      [3],
    ]);
  });
  it('moves off a pin with a line to its place', () => {
    const pin = { left: 85, top: 364, right: 115, bottom: 394 };
    const [place] = placeCrossings([{ kind: 'toll', at: at(100) }], WIDE, [
      pin,
    ]);
    expect(place!.end).not.toBeNull();
    const box = {
      left: 100 + place!.x - 15,
      top: 400 + place!.y - 15,
      right: 100 + place!.x + 15,
      bottom: 400 + place!.y + 15,
    };
    expect(touch(box, pin)).toBe(false);
  });
});

/** The middle of a line, away from what it ties. */
const middle = (
  from: { x: number; y: number },
  end: { x: number; y: number },
) =>
  [0.3, 0.4, 0.5, 0.6, 0.7].map((f) => ({
    x: from.x + end.x * f,
    y: from.y + end.y * f,
  }));

/** Everything a layout draws, by what it is. */
function drawn(scene: Scene, layout: Layout) {
  const out: { name: string; box: Box }[] = [];
  const add = (name: string, left: number, top: number, w: number, h: number) =>
    out.push({ name, box: { left, top, right: left + w, bottom: top + h } });
  for (const { lead, width, label } of layout.pins) {
    const { x, y } = scene.points[lead].at;
    // The number and a few px around it.
    add(`pin ${label}`, x - width / 2 + 3, y - 33, width - 6, 24);
  }
  layout.forecasts.forEach((place, i) => {
    if (!place) return;
    const x = scene.forecasts[i].at.x + place.x,
      y = scene.forecasts[i].at.y + place.y;
    add(`forecast ${i}`, x + 17, y + 1, 34, 32);
    add(`forecast ${i}`, x + 3, y + 36, 62, 14);
    if (place.members.length < 2) return;
    const left = place.count.left ? x : x + 40,
      top = y + (place.count.low ? 11 : -6);
    add(`count ${i}`, left, top, 28, 22);
  });
  layout.labels.forEach((place, i) => {
    const { point, width, height } = scene.labels[i];
    add(`ring ${i}`, point.x - 6, point.y - 6, 12, 12);
    if (!place) return;
    add(`label ${i}`, point.x + place.x, point.y + place.y, width, height);
    if (!place.side)
      for (const { x, y } of middle(point, place.end))
        add(`line ${i}`, x, y, 0.01, 0.01);
  });
  layout.crossings.forEach((place, i) => {
    if (!place) return;
    const { x, y } = scene.crossings[i].at;
    add(`crossing ${i}`, x + place.x - 12, y + place.y - 12, 24, 24);
    if (place.members.length > 1)
      add(`crossing ${i}`, x + place.x + 4, y + place.y - 21, 17, 15);
  });
  return out;
}

describe('layOut', () => {
  const random = seeded(12);
  const label = (x: number, y: number): MapLabel => ({
    point: { x, y },
    width: 64,
    height: 24,
    now: null,
  });
  /** A route of so many points and forecasts winding over the map. */
  const winding = (points: number, forecasts: number): Scene => {
    const turn = random() * 6,
      size = 40 + random() * 130;
    const place = (f: number) => ({
      x: Math.round(190 + size * Math.cos(turn + f * 5)),
      y: Math.round(330 + 1.3 * size * Math.sin(turn + f * 8)),
    });
    const extreme = (f: number) => label(place(f).x, place(f).y);
    return {
      ...MAP,
      covers: [{ left: 0, top: 760, right: 390, bottom: 844 }],
      points: Array.from({ length: points }, (_, i) => ({
        at: place(i / (points - 1)),
        number: i + 1,
      })),
      alone: null,
      widthOf,
      forecasts: Array.from({ length: forecasts }, (_, i) => ({
        ...forecast(0, { severity: i % 5 ? 0 : 1 }),
        at: place(i / (forecasts - 1)),
      })),
      wanted: null,
      labels: [extreme(random()), extreme(random())],
      crossings: Array.from({ length: 6 }, () => ({
        kind: 'toll' as const,
        at: place(random()),
      })),
      marks: [],
    };
  };
  it('hides nothing behind something else, whatever the route', () => {
    const problems: string[] = [];
    let labelsShown = 0;
    for (let round = 0; round < 300; round++) {
      const scene = winding(2 + (round % 14), 3 + (round % 12));
      const layout = layOut(scene);
      labelsShown += layout.labels.filter(Boolean).length;
      const all = drawn(scene, layout);
      const ring = (i: number) =>
        all.find(({ name }) => name === `ring ${i}`)!.box;
      all.forEach((a, i) => {
        for (const b of all.slice(i + 1)) {
          if (a.name === b.name || !touch(a.box, b.box)) continue;
          // The two places may be one, and a count is over its own symbol.
          if (a.name.startsWith('ring') && b.name.startsWith('ring')) continue;
          if (
            [a, b].some(({ name }) => name.startsWith('ring')) &&
            [a, b].some(({ name }) => /^(label|line)/.test(name)) &&
            touch(ring(0), ring(1))
          )
            continue;
          // A pin points at a place that is also the highest.
          if (a.name.startsWith('pin') && b.name.startsWith('ring')) continue;
          // A label's own line leaves its ring, also from under a number; a
          // count is on its own symbol.
          const [[kind, one], [other, two]] = [a, b].map(({ name }) =>
            name.split(' '),
          );
          if (
            one === two &&
            [
              'ring label',
              'ring line',
              'label line',
              'forecast count',
            ].includes(`${kind} ${other}`)
          )
            continue;
          if (
            a.name.startsWith('pin') &&
            all.some(
              ({ name, box }) =>
                name === b.name.replace('line', 'ring') && touch(box, a.box),
            )
          )
            continue;
          problems.push(`${round}: ${a.name} and ${b.name}`);
        }
      });
      // Nothing is lost: each is shown or counted once.
      const counted = (places: ({ members: number[] } | null)[]) =>
        places.flatMap((place) => place?.members ?? []).sort((a, b) => a - b);
      expect(counted(layout.forecasts)).toEqual(
        scene.forecasts.map((_, i) => i),
      );
      expect(counted(layout.crossings)).toEqual(
        scene.crossings.map((_, i) => i),
      );
      expect(counted(layout.pins)).toEqual(scene.points.map((_, i) => i));
    }
    expect(problems).toEqual([]);
    // Labels are left out only where there is really no room.
    expect(labelsShown).toBeGreaterThan(580);
  });
  it('keeps the same pins and counts while the map only slides', () => {
    for (let round = 0; round < 40; round++) {
      const scene = winding(8, 8);
      let layout = layOut(scene);
      const first = layout;
      for (let step = 1; step <= 5; step++) {
        const by = ({ x, y }: { x: number; y: number }) => ({
          x: x + step,
          y: y + step,
        });
        layout = layOut(
          {
            ...scene,
            points: scene.points.map((p) => ({ ...p, at: by(p.at) })),
            forecasts: scene.forecasts.map((f) => ({ ...f, at: by(f.at) })),
            crossings: scene.crossings.map((c) => ({ ...c, at: by(c.at) })),
            labels: scene.labels.map((l, i) => ({
              ...l,
              point: by(l.point),
              now: layout.labels[i],
            })),
          },
          layout,
        );
      }
      expect(layout.pins).toEqual(first.pins);
      expect(layout.forecasts.map((p) => p?.members)).toEqual(
        first.forecasts.map((p) => p?.members),
      );
    }
  });
});
