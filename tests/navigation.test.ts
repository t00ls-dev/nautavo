import { describe, expect, it } from 'vitest';
import type { Coord, Route, Step } from '../src/core';
import {
  OFF_ROUTE_DELAY,
  REROUTE_AFTER,
  REROUTE_INTERVAL,
  REROUTE_SESSION_CAP,
  compassHeading,
  createNavigationTracker,
  createOffRouteDetector,
  createRerouteSchedule,
  spliceRoute,
  isMoving,
  turnToward,
  navigationDistanceLabel,
  navigationManeuvers,
  upcomingItems,
  currentStretch,
  stopAt,
  nextStopName,
  startPass,
} from '../src/navigation';
import { indexTrack, legPositions } from '../src/track-position';

// About 111.2 m per 0.001° along the equator.
const M = 111.195;
const east = (from: number, to: number): Coord[] =>
  Array.from({ length: to - from + 1 }, (_, i) => [0, (from + i) * 0.001]);
const step = (extra: Partial<Step>): Step => ({
  name: 'Road',
  ref: '',
  distance: 100,
  duration: 10,
  ...extra,
});
/** About 2.2 km east with a right turn at 0.5 km and a left one at 1.5 km. */
const route = (extra: Partial<Route> = {}): Route => ({
  segments: [east(0, 20)],
  steps: [
    step({ name: 'Start road', kind: 'depart', at: [0, 0], distance: 5 * M }),
    step({
      name: 'Second road',
      kind: 'turn',
      modifier: 'right',
      at: [0, 0.005],
      distance: 10 * M,
    }),
    step({
      name: 'Third road',
      kind: 'turn',
      modifier: 'left',
      at: [0, 0.015],
      distance: 5 * M,
    }),
    step({ name: '', kind: 'arrive', at: [0, 0.02], distance: 0 }),
  ],
  distance: 20 * M,
  duration: 200,
  provider: 'OSRM',
  ...extra,
});

describe('navigation maneuvers', () => {
  it('lists every maneuver after the departure, the arrival included', () => {
    expect(
      navigationManeuvers(route()).map((m) => [m.step.name, Math.round(m.at)]),
    ).toEqual([
      ['Second road', Math.round(5 * M)],
      ['Third road', Math.round(15 * M)],
      ['', Math.round(20 * M)],
    ]);
  });
  it('has none for a track without directions', () => {
    expect(navigationManeuvers(route({ steps: [] }))).toEqual([]);
    expect(createNavigationTracker(route({ steps: [] })).hasManeuvers).toBe(
      false,
    );
  });
});

describe('navigation tracker', () => {
  it('gives the next maneuver, the one after it and the remaining distance', () => {
    const tracker = createNavigationTracker(route());
    const r = tracker.update({ coord: [0.0001, 0.002], accuracy: 5 })!;
    expect(r.progress).toBeCloseTo(2 * M, 0);
    expect(r.remaining).toBeCloseTo(18 * M, 0);
    expect(r.next?.step.name).toBe('Second road');
    expect(r.toNext).toBeCloseTo(3 * M, 0);
    expect(r.after?.step.name).toBe('Third road');
    expect(r.afterGap).toBeCloseTo(10 * M, 0);
    expect(r.weak).toBe(false);
    expect(r.arrived).toBe(false);
    expect(r.heading).toBeCloseTo(90, 3);
  });
  it('moves on once a maneuver is passed', () => {
    const tracker = createNavigationTracker(route());
    tracker.update({ coord: [0, 0.004], accuracy: 5 });
    const r = tracker.update({ coord: [0, 0.0052], accuracy: 5 })!;
    expect(r.next?.step.name).toBe('Third road');
    expect(r.after?.step.kind).toBe('arrive');
  });
  it('takes the pass at a known distance on a road used both ways', () => {
    // 1 km east and back on the same road.
    const both = route({
      segments: [[...east(0, 10), ...east(0, 9).reverse()]],
      steps: [],
      distance: 20 * M,
    });
    const tracker = createNavigationTracker(both);
    // 300 m from the start on the way back, then on the way out.
    expect(
      tracker.update({ coord: [0, 0.003], accuracy: 5 }, 17 * M)!.progress,
    ).toBeCloseTo(17 * M, 0);
    expect(
      tracker.update({ coord: [0, 0.003], accuracy: 5 }, 3 * M)!.progress,
    ).toBeCloseTo(3 * M, 0);
  });
  it('arrives near the end of the route, not just near its line', () => {
    const tracker = createNavigationTracker(route());
    expect(tracker.update({ coord: [0, 0.0199], accuracy: 5 })!.arrived).toBe(
      true,
    );
    // Far to the side of the end, the destination is not reached.
    expect(
      createNavigationTracker(route()).update({
        coord: [0.002, 0.02],
        accuracy: 5,
      })!.arrived,
    ).toBe(false);
  });
  it('does not arrive on a fix to the side of the end, however weak (#442)', () => {
    for (const accuracy of [5, 150, 400, NaN]) {
      const tracker = createNavigationTracker(route());
      tracker.update({ coord: [0, 0.01], accuracy: 5 });
      // Projected on the end, 111 m to the side.
      expect(tracker.update({ coord: [0.001, 0.02], accuracy })!.arrived).toBe(
        false,
      );
      // A good fix on the end then arrives.
      expect(tracker.update({ coord: [0, 0.0199], accuracy: 5 })!.arrived).toBe(
        true,
      );
    }
  });
  it('marks imprecise fixes as a weak signal', () => {
    const tracker = createNavigationTracker(route());
    expect(tracker.update({ coord: [0, 0.002], accuracy: 31 })!.weak).toBe(
      true,
    );
    expect(tracker.update({ coord: [0, 0.002], accuracy: NaN })!.weak).toBe(
      true,
    );
  });
  it('keeps the pass being travelled on an out-and-back route', () => {
    const back = [...east(0, 10)].reverse();
    const outAndBack = route({
      segments: [[...east(0, 10), ...back.slice(1)]],
      steps: [],
    });
    const tracker = createNavigationTracker(outAndBack);
    // Outbound, then the turnaround, then on the way back past the same spot.
    tracker.update({ coord: [0, 0.004], accuracy: 5 });
    tracker.update({ coord: [0, 0.01], accuracy: 5 });
    const r = tracker.update({ coord: [0, 0.004], accuracy: 5 })!;
    expect(r.progress).toBeCloseTo(16 * M, 0);
    expect(r.heading).toBeCloseTo(270, 3);
  });
  it('starts a loop at its start, not at its end in the same place', () => {
    // Out 1.1 km and back a meter beside it: start and end at the same spot.
    const back = east(0, 10)
      .reverse()
      .map(([lat, lon]): Coord => [lat + 0.00001, lon]);
    const loop = route({
      segments: [[...east(0, 10), ...back.slice(1)]],
      steps: [],
    });
    // GPS a few meters off, nearer the way back than the way out.
    const r = createNavigationTracker(loop).update({
      coord: [0.00001, 0.0001],
      accuracy: 10,
    })!;
    expect(r.arrived).toBe(false);
    expect(r.progress).toBeLessThan(2 * M);
  });
  it('continues on the pass it was on after a reload', () => {
    const back = [...east(0, 10)].reverse();
    const outAndBack = route({
      segments: [[...east(0, 10), ...back.slice(1)]],
      steps: [],
    });
    // Reloaded on the way back: the first fix is already on the return pass.
    const tracker = createNavigationTracker(outAndBack, [], 15 * M);
    const r = tracker.update({ coord: [0, 0.004], accuracy: 5 })!;
    expect(r.progress).toBeCloseTo(16 * M, 0);
  });
  it('without maneuvers counts down to the destination', () => {
    const r = createNavigationTracker(route({ steps: [] })).update({
      coord: [0, 0.005],
      accuracy: 5,
    })!;
    expect(r.next).toBeNull();
    expect(r.toNext).toBeCloseTo(15 * M, 0);
  });
});

describe('off the route', () => {
  it('needs a sustained distance beyond the accuracy-aware threshold', () => {
    const detect = createOffRouteDetector();
    // 60 m off with a 5 m accuracy: beyond 50 m, but not yet for long.
    expect(detect(60, 5, 0)).toBe(false);
    expect(detect(60, 5, OFF_ROUTE_DELAY - 1)).toBe(false);
    expect(detect(60, 5, OFF_ROUTE_DELAY)).toBe(true);
    // A fix back near the route in between restarts the wait.
    const again = createOffRouteDetector();
    again(60, 5, 0);
    again(20, 5, 3000);
    expect(again(60, 5, 6000)).toBe(false);
    expect(again(60, 5, 6000 + OFF_ROUTE_DELAY)).toBe(true);
  });
  it('scales the threshold with the accuracy and ignores poor fixes', () => {
    const detect = createOffRouteDetector();
    // 60 m off with a 40 m accuracy is within 1.5 × 40 m: still on route.
    detect(60, 40, 0);
    expect(detect(60, 40, 10000)).toBe(false);
    expect(detect(70, 40, 20000)).toBe(false);
    expect(detect(70, 40, 20000 + OFF_ROUTE_DELAY)).toBe(true);
    // A fix worse than 100 m changes nothing either way.
    expect(detect(0, 150, 40000)).toBe(true);
  });
  it('comes back on route only well inside the threshold (hysteresis)', () => {
    const detect = createOffRouteDetector();
    detect(80, 5, 0);
    expect(detect(80, 5, OFF_ROUTE_DELAY)).toBe(true);
    // Between 25 m and 50 m: neither back nor newly off.
    expect(detect(40, 5, 6000)).toBe(true);
    expect(detect(20, 5, 7000)).toBe(false);
  });
  it('points to a rejoin point ahead, never behind the progress', () => {
    const tracker = createNavigationTracker(route());
    tracker.update({ coord: [0, 0.004], accuracy: 5, time: 0 });
    // About 330 m north of the route, beside the 0.5 km mark.
    const off = { coord: [0.003, 0.005] as Coord, accuracy: 5 };
    expect(tracker.update({ ...off, time: 1000 })!.offRoute).toBe(false);
    const r = tracker.update({ ...off, time: 1000 + OFF_ROUTE_DELAY })!;
    expect(r.offRoute).toBe(true);
    // Ahead of the point straight below, where the trip is shortest.
    expect(r.rejoin!.at).toBeGreaterThan(r.progress);
    expect(r.rejoin!.at).toBeGreaterThan(5 * M + 50);
    expect(r.rejoin!.coord[0]).toBeCloseTo(0, 6);
    // Down and to the right: south-east.
    expect(r.rejoin!.bearing).toBeGreaterThan(90);
    expect(r.rejoin!.bearing).toBeLessThan(180);
    // The way left counts the straight line back.
    expect(r.remaining).toBeCloseTo(
      r.rejoin!.straight + 20 * M - r.rejoin!.at,
      0,
    );
    // Back on the route, the hint goes away.
    const back = tracker.update({ coord: [0, 0.008], accuracy: 5, time: 9000 });
    expect(back!.offRoute).toBe(false);
    expect(back!.rejoin).toBeNull();
  });
  it('rejoins the pass being travelled on an out-and-back route', () => {
    const back = [...east(0, 10)].reverse();
    const tracker = createNavigationTracker(
      route({ segments: [[...east(0, 10), ...back.slice(1)]], steps: [] }),
    );
    tracker.update({ coord: [0, 0.01], accuracy: 5, time: 0 });
    tracker.update({ coord: [0, 0.006], accuracy: 5, time: 1000 });
    const off = { coord: [0.002, 0.005] as Coord, accuracy: 5 };
    tracker.update({ ...off, time: 2000 });
    const r = tracker.update({ ...off, time: 2000 + OFF_ROUTE_DELAY })!;
    // On the way back (past 10 × M), heading west, not the outbound pass.
    expect(r.rejoin!.at).toBeGreaterThan(10 * M);
    expect(r.rejoin!.coord[1]).toBeLessThan(0.005);
  });
});

describe('recalculation', () => {
  it('waits 15 s off the route, then at most once a minute', () => {
    const plan = createRerouteSchedule();
    expect(plan.auto(REROUTE_AFTER - 1, 0, true)).toBe(false);
    expect(plan.auto(REROUTE_AFTER, 0, true)).toBe(true);
    expect(plan.auto(REROUTE_AFTER, null, true)).toBe(false);
    expect(plan.auto(REROUTE_AFTER, 0, false)).toBe(false);
    plan.start(REROUTE_AFTER, true);
    // Nothing while in flight, by hand or automatically.
    expect(plan.manual(REROUTE_AFTER + REROUTE_INTERVAL, true)).toBe(false);
    plan.finish();
    expect(plan.auto(REROUTE_AFTER + REROUTE_INTERVAL - 1, 0, true)).toBe(
      false,
    );
    expect(plan.wait(REROUTE_AFTER + 1000)).toBe(REROUTE_INTERVAL - 1000);
    expect(plan.auto(REROUTE_AFTER + REROUTE_INTERVAL, 0, true)).toBe(true);
    // The button follows the same interval, and only online.
    expect(plan.manual(REROUTE_AFTER + REROUTE_INTERVAL, false)).toBe(false);
    expect(plan.manual(REROUTE_AFTER + REROUTE_INTERVAL, true)).toBe(true);
  });
  it('stops automatic requests at the session cap, not the button', () => {
    const plan = createRerouteSchedule();
    let now = REROUTE_AFTER;
    for (let i = 0; i < REROUTE_SESSION_CAP; i++) {
      expect(plan.auto(now, 0, true)).toBe(true);
      plan.start(now, true);
      plan.finish();
      now += REROUTE_INTERVAL;
    }
    expect(plan.auto(now, 0, true)).toBe(false);
    expect(plan.manual(now, true)).toBe(true);
  });
  it('aims 300 m past the rejoin point, never past the next stop', () => {
    const tracker = createNavigationTracker(route(), [[0, 0.01]]);
    tracker.update({ coord: [0, 0.002], accuracy: 5, time: 0 });
    const rejoin = {
      coord: [0, 0.003] as Coord,
      at: 3 * M,
      straight: 100,
      bearing: 90,
    };
    expect(tracker.rerouteTarget(rejoin)!.at).toBeCloseTo(3 * M + 300, 0);
    // The stop at 1.1 km comes first.
    const far = { ...rejoin, at: 8 * M };
    expect(tracker.rerouteTarget(far)!.at).toBeCloseTo(10 * M, 0);
    expect(tracker.rerouteTarget(far)!.coord[1]).toBeCloseTo(0.01, 6);
    // Without stops, the end of the route.
    const free = createNavigationTracker(route());
    free.update({ coord: [0, 0.002], accuracy: 5, time: 0 });
    expect(free.rerouteTarget({ ...rejoin, at: 19.9 * M })!.at).toBeCloseTo(
      20 * M,
      0,
    );
  });
  it('aims at a stop passed only off the route (#443)', () => {
    // Stop at 1.1 km; on the route at 0.6 km, then 222 m to the side up to
    // 1.8 km, so the projection runs past the stop.
    const tracker = createNavigationTracker(route(), [[0, 0.01]]);
    let time = 0;
    tracker.update({ coord: [0, 0.005], accuracy: 5, time });
    const side = (x: number) => {
      time += OFF_ROUTE_DELAY;
      return tracker.update({ coord: [0.002, x * 0.001], accuracy: 5, time })!;
    };
    let r = side(6);
    for (let x = 8; x <= 18; x += 2) r = side(x);
    expect(r.progress).toBeGreaterThan(17 * M);
    expect(r.offRoute).toBe(true);
    expect(r.rejoin!.at).toBeCloseTo(10 * M, 0);
    expect(tracker.rerouteTarget(r.rejoin!)!.at).toBeCloseTo(10 * M, 0);
    // Back on the route at the stop: the next target is the end.
    time += OFF_ROUTE_DELAY;
    tracker.update({ coord: [0, 0.01], accuracy: 5, time });
    r = side(12);
    const far = { ...r.rejoin!, at: 19 * M };
    expect(tracker.rerouteTarget(far)!.at).toBeCloseTo(20 * M, 0);
  });
  it('splices the recalculated path onto the planned route', () => {
    // From 300 m north of the 0.4 km mark, east then south to 0.8 km.
    const fresh: Route = {
      segments: [
        [
          [0.0027, 0.004],
          [0.0027, 0.008],
          [0, 0.008],
        ],
      ],
      steps: [
        step({ name: 'Side road', kind: 'depart', at: [0.0027, 0.004] }),
        step({
          name: 'Cross road',
          kind: 'turn',
          modifier: 'right',
          at: [0.0027, 0.008],
        }),
        step({ name: '', kind: 'arrive', at: [0, 0.008], distance: 0 }),
      ],
      distance: 750,
      duration: 60,
      provider: 'OSRM',
    };
    const spliced = spliceRoute(route(), fresh, 8 * M);
    // One line: the recalculated path, then the planned track from 0.8 km.
    expect(spliced.segments).toHaveLength(1);
    expect(spliced.segments[0][0]).toEqual([0.0027, 0.004]);
    expect(spliced.segments[0].at(-1)![1]).toBeCloseTo(0.02, 9);
    // Its arrival is gone; the planned maneuvers after 0.8 km follow.
    expect(
      navigationManeuvers(spliced).map((m) => m.step.name || m.step.kind),
    ).toEqual(['Cross road', 'Third road', 'arrive']);
    expect(spliced.distance).toBeCloseTo(750 + 12 * M, 0);
    // Navigation on it starts at the position, on the route.
    const r = createNavigationTracker(spliced).update({
      coord: [0.0027, 0.0045],
      accuracy: 5,
      time: 0,
    })!;
    expect(r.offRoute).toBe(false);
    expect(r.next?.step.name).toBe('Cross road');
    expect(r.after?.step.name).toBe('Third road');
  });
  it('keeps GPX segment gaps after the target', () => {
    const gapped = route({
      segments: [east(0, 10), east(12, 20)],
      steps: [],
      provider: 'GPX',
    });
    const fresh: Route = {
      segments: [
        [
          [0.002, 0.004],
          [0, 0.006],
        ],
      ],
      steps: [],
      distance: 300,
      duration: null,
      provider: 'OSRM',
    };
    const spliced = spliceRoute(gapped, fresh, 6 * M);
    expect(spliced.segments).toHaveLength(2);
    expect(spliced.segments[1][0]).toEqual([0, 0.012]);
    expect(spliced.duration).toBeNull();
  });
});

describe('navigation labels', () => {
  it.each<[number, 'metric' | 'imperial', string]>([
    [4, 'metric', '10\u00a0m'],
    [87, 'metric', '90\u00a0m'],
    [263, 'metric', '250\u00a0m'],
    [990, 'metric', '1.0\u00a0km'],
    [1260, 'metric', '1.3\u00a0km'],
    [12400, 'metric', '12\u00a0km'],
    [20, 'imperial', '50\u00a0ft'],
    [120, 'imperial', '400\u00a0ft'],
    [320, 'imperial', '0.2\u00a0mi'],
    [20000, 'imperial', '12\u00a0mi'],
  ])('%d m in %s reads %s', (meters, units, label) => {
    expect(navigationDistanceLabel(meters, units)).toBe(label);
  });
  it('uses the language decimal separator', () => {
    expect(navigationDistanceLabel(1260, 'metric', 'pt-BR')).toBe(
      '1,3\u00a0km',
    );
  });
});

describe('navigation heading', () => {
  it('switches between moving and stopped with hysteresis', () => {
    expect(isMoving(1.5, false)).toBe(false);
    expect(isMoving(2.5, false)).toBe(true);
    expect(isMoving(1.5, true)).toBe(true);
    expect(isMoving(0.5, true)).toBe(false);
    expect(isMoving(null, true)).toBe(true);
    expect(isMoving(null, false)).toBe(false);
  });
  it('reads the compass from iOS and from absolute orientation', () => {
    expect(
      compassHeading({ alpha: 10, absolute: false, webkitCompassHeading: 45 }),
    ).toBe(45);
    expect(compassHeading({ alpha: 90, absolute: true })).toBe(270);
    expect(compassHeading({ alpha: 0, absolute: true })).toBe(0);
    // Without a north reference there is no compass.
    expect(compassHeading({ alpha: 90, absolute: false })).toBeNull();
    expect(compassHeading({ alpha: null, absolute: true })).toBeNull();
    // A phone turned to landscape points 90° further.
    expect(compassHeading({ alpha: 0, absolute: true }, 90)).toBe(90);
  });
  it('smooths along the shorter arc across north', () => {
    expect(turnToward(350, 10, 0.5)).toBeCloseTo(0, 6);
    expect(turnToward(10, 350, 0.5)).toBeCloseTo(0, 6);
    expect(turnToward(90, 180, 0.25)).toBeCloseTo(112.5, 6);
  });
});

describe('upcoming list', () => {
  const turns = navigationManeuvers(route());
  const stops = [
    { at: 12 * M, name: 'Café' },
    { at: 20 * M, name: 'Destination' },
  ];
  const kinds = (progress: number) =>
    upcomingItems(turns, stops, progress).map((i) =>
      i.kind === 'stop' ? i.name : i.step.name,
    );

  it('lists the turns and stops ahead in order, the destination last', () => {
    expect(kinds(0)).toEqual([
      'Second road',
      'Café',
      'Third road',
      'Destination',
    ]);
    expect(upcomingItems(turns, stops, 0).at(-1)).toMatchObject({
      kind: 'stop',
      destination: true,
    });
  });

  it('names the intermediate stop an arrive maneuver reaches, never the destination', () => {
    expect(stopAt(stops, 12 * M + 150)).toBe('Café');
    expect(stopAt(stops, 12 * M + 400)).toBeNull();
    expect(stopAt(stops, 20 * M)).toBeNull();
  });

  it('names the stretch the traveler is on, numbered among the stretches', () => {
    const departure = route().steps[0];
    const at = (progress: number) => {
      const s = currentStretch(turns, progress, departure);
      return s && [s.step.name, s.index, s.total];
    };
    expect(at(0)).toEqual(['Start road', 1, 3]);
    expect(at(6 * M)).toEqual(['Second road', 2, 3]);
    expect(at(19 * M)).toEqual(['Third road', 3, 3]);
    // Without a departure step the stretches start at the first maneuver.
    expect(currentStretch(turns, 0, null)?.index).toBe(1);
    expect(currentStretch([], 0, null)).toBeNull();
  });

  it('drops what has been passed', () => {
    expect(kinds(6 * M)).toEqual(['Café', 'Third road', 'Destination']);
    expect(kinds(16 * M)).toEqual(['Destination']);
  });

  it('keeps the arrival when the destination is off the track', () => {
    const off = [{ at: null, name: 'Destination' }];
    expect(upcomingItems(turns, off, 16 * M).map((i) => i.kind)).toEqual([
      'maneuver',
    ]);
  });

  it('places route points on the track, null when far from it', () => {
    expect(
      legPositions(
        [east(0, 20)],
        [
          [0, 0.01],
          [0.01, 0.01],
          [0, 0.02],
        ],
      ),
    ).toEqual([expect.closeTo(10 * M, 0), null, expect.closeTo(20 * M, 0)]);
  });
});

describe('which pass a navigation starts on (#191)', () => {
  // Out and back along the same road: 2.2 km east, then 2.2 km west.
  const out = east(0, 20);
  const back = out.slice(0, -1).reverse();
  const outAndBack = indexTrack([[...out, ...back]]);
  const fix = (
    lon: number,
    extra: { accuracy?: number; course?: number } = {},
  ) => ({
    coord: [0, lon] as Coord,
    accuracy: 5,
    ...extra,
  });

  it('asks between both passes in the middle of an out-and-back road', () => {
    const found = startPass(outAndBack, fix(0.008));
    expect(Array.isArray(found)).toBe(true);
    expect((found as { at: number }[]).map((p) => Math.round(p.at))).toEqual(
      [8 * M, 32 * M].map(Math.round),
    );
  });

  it('takes the start near it, so a loop or an out-and-back begins there', () => {
    expect(startPass(outAndBack, fix(0.002))).toBeCloseTo(2 * M, 0);
  });

  it('takes the pass the GPS course follows', () => {
    expect(startPass(outAndBack, fix(0.008, { course: 95 }))).toBeCloseTo(
      8 * M,
      0,
    );
    expect(startPass(outAndBack, fix(0.008, { course: 260 }))).toBeCloseTo(
      32 * M,
      0,
    );
    // Across the road, the course tells nothing.
    expect(
      Array.isArray(startPass(outAndBack, fix(0.008, { course: 0 }))),
    ).toBe(true);
  });

  it('never asks on a road used once', () => {
    expect(startPass(indexTrack([out]), fix(0.008))).toBeCloseTo(8 * M, 0);
  });

  it('waits while the fix is off the route or too inaccurate', () => {
    expect(startPass(outAndBack, { coord: [0.005, 0.008], accuracy: 5 })).toBe(
      null,
    );
    expect(startPass(outAndBack, fix(0.008, { accuracy: 150 }))).toBeNull();
  });

  it('offers at most three passes, the nearest first', () => {
    const shifted =
      (lat: number) =>
      (c: Coord): Coord => [lat, c[1]];
    const four = indexTrack([
      [
        ...out.map(shifted(0)),
        ...back.map(shifted(0.00004)),
        ...out.slice(1).map(shifted(0.00008)),
        ...back.map(shifted(0.00012)),
      ],
    ]);
    const found = startPass(four, fix(0.008, { accuracy: 20 }));
    expect(Array.isArray(found) && found.map((p) => p.at / M)).toEqual([
      expect.closeTo(8, 1),
      expect.closeTo(32, 1),
      expect.closeTo(48, 1),
    ]);
  });

  it('the tracker asks once and follows the chosen pass', () => {
    const loop = route({ segments: [[...out, ...back]], steps: [] });
    const tracker = createNavigationTracker(loop, [], 0, true);
    tracker.update(fix(0.008));
    expect(tracker.choices).toHaveLength(2);
    tracker.choose(tracker.choices![1].at);
    expect(tracker.choices).toBeNull();
    const r = tracker.update(fix(0.0079));
    expect(r!.progress).toBeCloseTo(32.1 * M, 0);
    expect(tracker.update(fix(0.0078))!.progress).toBeCloseTo(32.2 * M, 0);
  });

  it('without asking, the tracker starts on the first pass as before', () => {
    const loop = route({ segments: [[...out, ...back]], steps: [] });
    const tracker = createNavigationTracker(loop);
    expect(tracker.update(fix(0.008))!.progress).toBeCloseTo(8 * M, 0);
    expect(tracker.choices).toBeNull();
  });

  it('names the next route point after a pass, else the destination', () => {
    const stops = [
      { at: 1000, name: 'Peak' },
      { at: null, name: 'Lost' },
      { at: 2000, name: 'Home' },
    ];
    expect(nextStopName(stops, 500)).toBe('Peak');
    expect(nextStopName(stops, 1500)).toBe('Home');
    expect(nextStopName(stops, 1990)).toBe('Home');
    expect(nextStopName([], 0)).toBe('Destination');
  });
});
