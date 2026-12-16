import { describe, expect, it } from 'vitest';
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { random } from './random';
import {
  addressHash,
  defaults,
  MAX_POINTS,
  parseCoordinates,
  encodeState,
  encodeStateV1,
  avoidsUnpaved,
  decodeState,
  validateState,
  validRoute,
  highways,
  generateGpx,
  importGpx,
  controlIndices,
  meters,
  localSections,
  filename,
  type Coord,
  type Route,
  type Step,
} from '../src/core';
const route: Route = {
  segments: [
    [
      [-22.9, -43.1],
      [-22.91, -43.11],
      [-22.92, -43.12],
    ],
    [
      [-23, -44],
      [-23.01, -44.01],
    ],
  ],
  steps: [],
  distance: 1234,
  duration: 600,
  provider: 'Test',
};
const step = (ref: string, name = 'Road', distance = 1000): Step => ({
  ref,
  name,
  distance,
  duration: 100,
});
describe('coordinates', () => {
  it.each([
    '-22.6917362, -43.4589026',
    '(-22.6917362, -43.4589026)',
    ' -22.6917362; -43.4589026 ',
  ])('parses %s in latitude, longitude order', (s) =>
    expect(parseCoordinates(s)).toEqual([-22.6917362, -43.4589026]),
  );
  it.each([
    '91,0',
    '0,-181',
    'NaN,0',
    'Infinity,1',
    '-22,5,-43,5',
    '22',
    'road name',
    '1,2 garbage',
    '1e300,4',
    '',
  ])('rejects %s', (s) => expect(parseCoordinates(s)).toBeNull());
  it('accepts valid boundaries', () =>
    expect(parseCoordinates('-90,180')).toEqual([-90, 180]));
});
describe('URL state', () => {
  it('roundtrips Unicode labels, points, options and custom server', () => {
    const s = defaults();
    s.name = 'Viagem \u2600 & Tijuca';
    s.osrm = 'https://example.org/osrm';
    s.points = [
      { name: 'Café', coord: [-22, -43] },
      { name: 'Beach', coord: null },
    ];
    s.prefer = false;
    expect(decodeState(encodeState(s))).toEqual(s);
  });
  it('loads an empty link', () => expect(decodeState('')).toEqual(defaults()));
  it.each(['#bad', '#v1=invalid!'])('rejects malformed links', (s) =>
    expect(() => decodeState(s)).toThrow(),
  );
  it('rejects coordinates outside Earth', () => {
    const s = defaults();
    s.points[0].coord = [100, 0];
    expect(() => decodeState(encodeState(s))).toThrow();
  });
  it('rejects script server URLs', () => {
    const s = defaults();
    s.osrm = 'javascript:alert(1)';
    expect(() => decodeState(encodeState(s))).toThrow();
  });
});
describe('short v2 links', () => {
  const toLink = (payload: unknown) =>
    '#v2=' +
    btoa(
      Array.from(deflateSync(strToU8(JSON.stringify(payload))), (b) =>
        String.fromCharCode(b),
      ).join(''),
    )
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '');
  const payloadOf = (hash: string) =>
    JSON.parse(
      strFromU8(
        inflateSync(
          Uint8Array.from(
            atob(hash.slice(4).replaceAll('-', '+').replaceAll('_', '/')),
            (c) => c.charCodeAt(0),
          ),
        ),
      ),
    ) as unknown[];
  const sample = () => {
    const s = defaults();
    s.name = 'Observatório / Casa';
    s.language = 'pt';
    s.departure = '2026-11-08T09:00:00.000Z';
    s.points = [
      {
        name: 'Rua André Ricardo, Nova Iguaçu, Rio de Janeiro, Brasil',
        coord: [-22.6916306, -43.4588722],
      },
      {
        name: 'Parada Costa Verde, Rodovia Governador Mário Covas, Itaguaí, Rio de Janeiro, Brasil',
        coord: [-22.8853404, -43.8347194],
      },
      { name: 'Observatório Nuclear, 522', coord: [-23.0058113, -44.4657886] },
      { name: 'Stop 4', coord: [-22.667042962969365, -43.841988444328315] },
      {
        name: 'Rua André Ricardo, Vila Iguaçuana',
        coord: [-22.6916306, -43.4588722],
      },
    ];
    return s;
  };
  it('writes v2 links and roundtrips every option', () => {
    const s = sample();
    s.prefer = false;
    s.points.splice(1, 0, { name: 'Draft', coord: null });
    const hash = encodeState(s);
    expect(hash.startsWith('#v2=')).toBe(true);
    const back = decodeState(hash);
    expect(back.points[1]).toEqual({ name: 'Draft', coord: null });
    expect(back.points[4].coord).toEqual([-22.667043, -43.841988]);
    expect({ ...back, points: [] }).toEqual({ ...s, points: [] });
  });
  it('is much shorter than the v1 link for a typical route', () => {
    const s = sample();
    expect(encodeStateV1(s).length).toBeGreaterThan(900);
    expect(encodeState(s).length).toBeLessThan(400);
  });
  it('omits default servers and keeps custom ones', () => {
    const s = defaults();
    expect(payloadOf(encodeState(s))).toEqual([
      [['Start'], ['Destination']],
      1,
      '',
    ]);
    s.valhalla = 'https://example.org/valhalla';
    expect(payloadOf(encodeState(s)).at(-1)).toEqual([
      '',
      'https://example.org/valhalla',
      '',
    ]);
    expect(decodeState(encodeState(s))).toEqual(s);
  });
  it('ignores distance units in older links and keeps their slot as 0', () => {
    const s = defaults();
    s.language = 'pt';
    // Index 3 held the units ('m' or 'i'); it is now always 0.
    expect(payloadOf(encodeState(s))[3]).toBe(0);
    for (const units of ['m', 'i', 'x', 7]) {
      const back = decodeState(
        toLink([[['Start'], ['Destination']], 1, '', units, 'pt']),
      );
      expect(back).not.toHaveProperty('units');
      expect(back.language).toBe('pt');
    }
    for (const units of ['metric', 'imperial', 'invalid']) {
      const legacy = { ...s, units } as typeof s;
      expect(decodeState(encodeStateV1(legacy))).toEqual(s);
      expect(validateState(legacy)).toEqual(s);
    }
  });
  it('keeps Avoid unpaved roads in slot 8, on by default and 2 when off (#38)', () => {
    const s = defaults();
    expect(avoidsUnpaved(s)).toBe(true);
    s.avoidUnpaved = false;
    expect(avoidsUnpaved(s)).toBe(false);
    expect(payloadOf(encodeState(s))).toEqual([
      [['Start'], ['Destination']],
      1,
      '',
      0,
      0,
      0,
      0,
      0,
      2,
    ]);
    expect(decodeState(encodeState(s))).toEqual(s);
    expect(decodeState(encodeStateV1(s))).toEqual(s);
    // On, the slot is left out.
    expect(payloadOf(encodeState(defaults()))).toHaveLength(3);
    // Links, saved routes and backups from before the option, or from while
    // it was off by default (1 when on), open with it on.
    for (const link of [
      toLink([[['Start'], ['Destination']], 1, '']),
      toLink([[['Start'], ['Destination']], 1, '', 0, 0, 0, 0, 0, 1]),
    ])
      expect(decodeState(link)).not.toHaveProperty('avoidUnpaved');
    expect(validateState({ ...defaults(), avoidUnpaved: true })).toEqual(
      defaults(),
    );
    for (const value of [3, 'yes'])
      expect(() =>
        decodeState(toLink([[['A'], ['B']], 1, '', 0, 0, 0, 0, 0, value])),
      ).toThrow();
    expect(() => validateState({ ...defaults(), avoidUnpaved: 1 })).toThrow();
  });
  it('still reads v1 links', () => {
    const s = sample();
    expect(decodeState(encodeStateV1(s))).toEqual(s);
  });
  it.each([
    ['not deflate', '#v2=invalid!'],
    ['not an array', toLink({ points: [] })],
    ['a bad point', toLink([[['A', 1, 2], 'B'], 1, ''])],
    [
      'coordinates outside Earth',
      toLink([
        [
          ['A', 100, 0],
          ['B', 0, 0],
        ],
        1,
        '',
      ]),
    ],
    [
      'a non-boolean option',
      toLink([
        [
          ['A', 1, 2],
          ['B', 0, 0],
        ],
        2,
        '',
      ]),
    ],
    [
      'a script server',
      toLink([
        [
          ['A', 1, 2],
          ['B', 0, 0],
        ],
        1,
        '',
        0,
        0,
        0,
        0,
        ['javascript:alert(1)', '', ''],
      ]),
    ],
    [
      'malformed servers',
      toLink([
        [
          ['A', 1, 2],
          ['B', 0, 0],
        ],
        1,
        '',
        0,
        0,
        0,
        0,
        'x',
      ]),
    ],
  ])('rejects %s', (_, hash) => expect(() => decodeState(hash)).toThrow());
  it('rejects oversized links and payloads', () => {
    expect(() => decodeState('#v2=' + 'A'.repeat(60000))).toThrow();
    const bomb = toLink([
      [
        ['A'.repeat(300000), 1, 2],
        ['B', 0, 0],
      ],
      1,
      '',
    ]);
    expect(bomb.length).toBeLessThan(8000);
    expect(() => decodeState(bomb)).toThrow('invalid or too large');
  });
  /** Random UTF-16 text: BMP letters and lone surrogates compress least. */
  const noise = (next: () => number, length: number) =>
    Array.from({ length }, () =>
      String.fromCharCode(
        next() < 0.5
          ? 0xd800 + Math.floor(next() * 0x800)
          : 0xe000 + Math.floor(next() * 0x2000),
      ),
    ).join('');
  const largest = (seed: number, place = 240) => {
    const next = random(seed);
    const s = defaults();
    s.points = Array.from({ length: MAX_POINTS }, () => ({
      name: noise(next, place),
      coord: [next() * 180 - 90, next() * 360 - 180] as Coord,
    }));
    s.name = noise(next, 160);
    s.language = 'pt';
    s.departure = '2026-12-16T10:00:00.000Z';
    s.prefer = false;
    s.avoidUnpaved = false;
    return s;
  };
  it.each([1, 2, 3])(
    'reads back the largest route the editor allows (seed %i, #445)',
    (seed) => {
      const s = largest(seed);
      const hash = addressHash(s);
      expect(hash).toBe(encodeState(s));
      expect(hash.length).toBeGreaterThan(8000);
      expect(decodeState(hash).points).toHaveLength(MAX_POINTS);
    },
  );
  it('writes no address past what it reads', () =>
    expect(addressHash(largest(1, 2000))).toBe(''));
  it('validates editor and backup state without rounding coordinates', () => {
    const s = sample();
    expect(validateState(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(() => validateState(null)).toThrow();
    expect(() => validateState({ ...s, points: [] })).toThrow();
  });
});
describe('route validation', () => {
  const good = (): Route => ({
    segments: [
      [
        [-22.9, -43.1],
        [-22.91, -43.11],
      ],
    ],
    steps: [{ name: 'Road', ref: '', distance: 10, duration: 1, kind: 'turn' }],
    distance: 10,
    duration: null,
    provider: 'OSRM',
    snapped: [[-22.9, -43.1]],
  });
  it('accepts a complete route', () => expect(validRoute(good())).toBe(true));
  it('accepts steps with and without maneuver details', () => {
    const r = good();
    r.steps.push({
      name: 'Avenue',
      ref: '',
      distance: 5,
      duration: 1,
      kind: 'roundabout',
      modifier: 'slight left',
      exit: 2,
      at: [-22.905, -43.105],
    });
    r.steps.push({
      name: 'Unnamed road',
      ref: '',
      distance: 5,
      duration: 1,
      kind: 'fork',
      branch: 'RJ-071',
      toward: 'Ilha do Governador, Aeroporto Internacional',
      exitNumber: '12A',
    });
    expect(validRoute(r)).toBe(true);
  });
  it.each<[string, (r: Route) => void]>([
    ['coordinates outside Earth', (r) => (r.segments[0][0] = [91, 0])],
    ['NaN coordinates', (r) => (r.segments[0][1] = [Number.NaN, 0])],
    ['a one-point segment', (r) => (r.segments[0] = [[-22.9, -43.1]])],
    ['a negative distance', (r) => (r.distance = -1)],
    [
      'a non-string step name',
      (r) => ((r.steps[0] as { name: unknown }).name = 1),
    ],
    [
      'a non-string step kind',
      (r) => ((r.steps[0] as { kind: unknown }).kind = 1),
    ],
    [
      'an unknown step modifier',
      (r) => ((r.steps[0] as { modifier: unknown }).modifier = 'backwards'),
    ],
    ['a fractional roundabout exit', (r) => (r.steps[0].exit = 1.5)],
    ['an out-of-range roundabout exit', (r) => (r.steps[0].exit = 0)],
    ['an invalid maneuver location', (r) => (r.steps[0].at = [0, 181])],
    [
      'a non-string sign',
      (r) => ((r.steps[0] as { toward: unknown }).toward = 7),
    ],
    ['an empty sign route number', (r) => (r.steps[0].branch = '')],
    ['an over-long sign', (r) => (r.steps[0].toward = 'x'.repeat(201))],
    ['a sign with a line break', (r) => (r.steps[0].exitNumber = '1\n2')],
    ['invalid snapped points', (r) => (r.snapped = [[0, 200]])],
  ])('rejects %s', (_, change) => {
    const r = good();
    change(r);
    expect(validRoute(r)).toBe(false);
  });
  it('rejects non-objects', () => {
    expect(validRoute(null)).toBe(false);
    expect(validRoute('route')).toBe(false);
  });
});
describe('waypoints of an imported file', () => {
  const at = (n: number) => -22 - n * 0.001;
  const wpt = (name: string, lat: number, lon = -43) =>
    `<wpt lat="${lat}" lon="${lon}"><name>${name}</name></wpt>`;
  const read = (waypoints: string, steps: number[]) => {
    const file = importGpx(
      `<gpx>${waypoints}<trk><trkseg>${steps.map((n) => `<trkpt lat="${at(n)}" lon="-43"/>`).join('')}</trkseg></trk></gpx>`,
    );
    return {
      names: file.points.slice(1, -1).map((p) => p.name),
      far: file.leftWaypoints.far,
      overLimit: file.leftWaypoints.overLimit,
    };
  };
  const out = Array.from({ length: 41 }, (_, n) => n);
  it('become stops in the order the track passes them', () =>
    expect(
      read(wpt('C', at(30)) + wpt('A', at(10)) + wpt('B', at(20)), out),
    ).toEqual({ names: ['A', 'B', 'C'], far: 0, overLimit: 0 }));
  it('keep their order where the track comes back, if it fits', () =>
    expect(
      read(
        wpt('Out', at(15)) + wpt('Top', at(39)) + wpt('Back', at(15)),
        [...out, ...out.slice(1, -1).reverse(), 1, 0].slice(0, 80),
      ).names,
    ).toEqual(['Out', 'Top', 'Back']));
  it('are left out, and counted, beyond 1 km of the track', () =>
    expect(
      read(
        wpt('Far', 10, 10) +
          wpt('Near', at(20), -43.009) +
          wpt('Beyond', at(20), -43.011),
        out,
      ),
    ).toEqual({ names: ['Near'], far: 2, overLimit: 0 }));
  it("round-trip a route with the most points, Nautavo's own file (#446)", () => {
    const track: Coord[] = Array.from({ length: 60 }, (_, n) => [at(n), -43]);
    const route: Route = {
      segments: [track],
      steps: [],
      distance: 0,
      duration: null,
      provider: 'OSRM',
    };
    const points = Array.from({ length: MAX_POINTS }, (_, n) => ({
      name: `Place ${n}`,
      coord:
        track[n === MAX_POINTS - 1 ? track.length - 1 : n === 0 ? 0 : n + 5],
    }));
    const file = importGpx(generateGpx(route, points, 'Route'));
    expect(file.points.map((p) => p.name)).toEqual(points.map((p) => p.name));
    expect(file.route.segments).toEqual([track]);
    expect(file.leftWaypoints).toEqual({ far: 0, overLimit: 0 });
  });
  it('past the limit are left out and counted apart from far ones (#446)', () => {
    const track = Array.from({ length: 70 }, (_, n) => n);
    const near = Array.from({ length: 60 }, (_, n) =>
      wpt(`P${n + 1}`, at(n + 5)),
    ).join('');
    const file = read(near + wpt('Far', 10, 10), track);
    expect(file.names).toEqual(
      Array.from({ length: MAX_POINTS - 2 }, (_, n) => `P${n + 1}`),
    );
    expect(file.far).toBe(1);
    expect(file.overLimit).toBe(12);
  });
});
describe('the ends of an imported file', () => {
  const at = (n: number) => -22 - n * 0.001;
  const wpt = (name: string, lat: number, lon = -43) =>
    `<wpt lat="${lat}" lon="${lon}"><name>${name}</name></wpt>`;
  const trk = (steps: number[]) =>
    `<trk><trkseg>${steps.map((n) => `<trkpt lat="${at(n)}" lon="-43"/>`).join('')}</trkseg></trk>`;
  const out = Array.from({ length: 41 }, (_, n) => n);
  const loop = [...out, ...out.slice(0, -1).reverse()];
  const read = (waypoints: string, steps = out) =>
    importGpx(`<gpx>${waypoints}${trk(steps)}</gpx>`);
  const names = (file: ReturnType<typeof importGpx>) =>
    file.points.map((p) => p.name);
  /** 20 m east of a place, within the reach of an end. */
  const beside = 20 / 103_000;
  it('take the names of waypoints there, with no stops added', () => {
    const file = read(wpt('Praia', at(0)) + wpt('Lagoa', at(40)));
    expect(names(file)).toEqual(['Praia', 'Lagoa']);
    // Placed on the track: edits keep the unchanged track without locating them.
    expect(file.indices).toEqual([0, 40]);
    expect(file.automaticStops).toBe(false);
  });
  it('take them within 30 m, and a waypoint farther is a stop', () =>
    expect(
      names(
        read(
          wpt('Praia', at(0), -43 + beside) +
            wpt('Kiosk', at(0), -43 + 2 * beside) +
            wpt('Lagoa', at(40), -43 - beside),
        ),
      ),
    ).toEqual(['Praia', 'Kiosk', 'Lagoa']));
  it('never take a name of digits only, as devices number their points', () => {
    // An out-and-back track, which gets automatic stops.
    const plain = read('', loop);
    const numbered = read(wpt('001', at(0)) + wpt(' 002 ', at(0)), loop);
    expect(names(numbered)[0]).toBe('Start');
    expect(names(numbered).at(-1)).toBe('Destination');
    expect(numbered.points).toEqual(plain.points);
    expect(numbered.indices).toEqual(plain.indices);
    expect(plain.points.length).toBeGreaterThan(2);
  });
  it('never take a name without a letter: symbols or emoji only', () => {
    expect(names(read(wpt('🏖️', at(0)) + wpt('!!!', at(40))))).toEqual(
      names(read('')),
    );
    expect(
      names(read(wpt('Praia 🏖️', at(0)) + wpt('!!! Lagoa', at(40)))),
    ).toEqual(['Praia 🏖️', '!!! Lagoa']);
  });
  it('take the first usable name at the start and the last at the end', () =>
    expect(
      names(
        read(
          wpt('001', at(0)) +
            wpt('Praia', at(0)) +
            wpt('Kiosk', at(0)) +
            wpt('Lagoa', at(40)) +
            wpt('002', at(40)),
        ),
      ),
    ).toEqual(['Praia', 'Lagoa']));
  it('keep accents, special characters and repeated names', () =>
    expect(
      names(
        read(
          wpt('Caf&#233; &amp; &lt;Bar&gt; "Z"', at(0)) +
            wpt('Caf&#233; &amp; &lt;Bar&gt; "Z"', at(20)) +
            wpt('Caf&#233; &amp; &lt;Bar&gt; "Z"', at(30)) +
            wpt('São João', at(40)),
        ),
      ),
    ).toEqual([
      'Café & <Bar> "Z"',
      'Café & <Bar> "Z"',
      'Café & <Bar> "Z"',
      'São João',
    ]));
  it('of a loop are named in the order of the file', () => {
    expect(
      names(
        read(
          wpt('Praia', at(0)) +
            wpt('Top', at(40)) +
            wpt('Return to start', at(0)),
          loop,
        ),
      ),
    ).toEqual(['Praia', 'Top', 'Return to start']);
    // One waypoint at both ends of a loop names both, with no stops added.
    const one = read(wpt('Praia', at(0)), loop);
    expect(names(one)).toEqual(['Praia', 'Praia']);
    expect(one.indices).toEqual([0, loop.length - 1]);
    expect(one.automaticStops).toBe(false);
  });
  it('of a file with two track points and named waypoints', () =>
    expect(
      names(read(wpt('Praia', at(0)) + wpt('Lagoa', at(40)), [0, 40])),
    ).toEqual(['Praia', 'Lagoa']));
  it("keep the file's stops between them, unnamed ones as Stop", () =>
    expect(
      names(
        read(
          wpt('Praia', at(0)) +
            wpt('B', at(25)) +
            '<wpt lat="' +
            at(30) +
            '" lon="-43"/>' +
            wpt('A', at(10)) +
            wpt('Lagoa', at(40)),
        ),
      ),
    ).toEqual(['Praia', 'A', 'B', 'Stop', 'Lagoa']));
  it('of a route only are named by its first and last route points', () => {
    const rtept = (n: number, name = '') =>
      `<rtept lat="${at(n)}" lon="-43">${name && `<name>${name}</name>`}</rtept>`;
    const file = importGpx(
      `<gpx><rte>${rtept(0, 'Praia')}${rtept(20, 'Turn left')}${rtept(40, 'Lagoa')}</rte></gpx>`,
    );
    expect(names(file)).toEqual(['Praia', 'Lagoa']);
    expect(file.route.segments[0]).toHaveLength(3);
    // A waypoint there comes first, at either end alike.
    expect(
      names(
        importGpx(
          `<gpx>${wpt('Beach', at(0))}${wpt('Lake', at(40))}<rte>${rtept(0, 'Praia')}${rtept(40, 'Lagoa')}</rte></gpx>`,
        ),
      ),
    ).toEqual(['Beach', 'Lake']);
    expect(
      names(
        importGpx(
          `<gpx>${wpt('Lake', at(40))}<rte>${rtept(0, 'Praia')}${rtept(40, 'Lagoa')}</rte></gpx>`,
        ),
      ),
    ).toEqual(['Praia', 'Lake']);
    // As in gpxpy's gpx1.0_with_all_fields.gpx and gpx1.1_with_all_fields.gpx:
    // a track of one point, so the route is the path, and its first route
    // point named.
    expect(
      names(
        importGpx(
          `<gpx>${wpt('Far', 10, 10)}<trk><trkseg><trkpt lat="1" lon="1"/></trkseg></trk><rte>${rtept(0, 'example name r')}${rtept(20)}${rtept(40)}</rte></gpx>`,
        ),
      ),
    ).toEqual(['example name r', 'Destination']);
    // With a track, the track is the path and the route is left alone.
    expect(
      names(
        importGpx(
          `<gpx><rte>${rtept(0, 'Old')}${rtept(40, 'Route')}</rte>${trk(out)}</gpx>`,
        ),
      ),
    ).toEqual(names(read('')));
  });
  it('ignore names of track points, which are no stops', () =>
    expect(
      importGpx(
        `<gpx><trk><trkseg>${out.map((n) => `<trkpt lat="${at(n)}" lon="-43"><name>P${n}</name></trkpt>`).join('')}</trkseg></trk></gpx>`,
      ).points,
    ).toEqual(read('').points));
  it('come back the same from an exported file, again and again', () => {
    const first = read(
      wpt('Praia', at(0)) + wpt('Morro', at(20)) + wpt('Lagoa', at(40)),
    );
    const again = importGpx(generateGpx(first.route, first.points, 'Route'));
    const third = importGpx(generateGpx(again.route, again.points, 'Route'));
    expect(names(again)).toEqual(['Praia', 'Morro', 'Lagoa']);
    expect(third.points).toEqual(again.points);
    expect(third.route.segments).toEqual(first.route.segments);
    const two = read(wpt('Praia', at(0)) + wpt('Lagoa', at(40)));
    const back = importGpx(generateGpx(two.route, two.points, 'Route'));
    expect(back.points).toEqual(two.points);
    // A file with unnamed ends keeps Start and Destination.
    const plain = read('');
    expect(
      importGpx(generateGpx(plain.route, plain.points, 'Route')).points,
    ).toEqual(plain.points);
  });
});
describe('what a GPX calls itself', () => {
  const track = (name = '') =>
    `<trk>${name}<trkseg><trkpt lat="1" lon="1"/><trkpt lat="1.1" lon="1"/></trkseg></trk>`;
  it('is never the name of one of its points', () => {
    const cafe = '<wpt lat="1" lon="1"><name>Cafe</name></wpt>';
    expect(importGpx(`<gpx>${cafe}${track()}</gpx>`).name).toBe('');
    expect(
      importGpx(`<gpx>${cafe}${track('<name>Loop</name>')}</gpx>`).name,
    ).toBe('Loop');
  });
  it('is its metadata or GPX 1.0 name before the track', () => {
    const named = track('<name>Track</name>');
    expect(
      importGpx(`<gpx><metadata><name>File</name></metadata>${named}</gpx>`)
        .name,
    ).toBe('File');
    expect(importGpx(`<gpx><name>Old</name>${named}</gpx>`).name).toBe('Old');
  });
  it('refuses empty coordinates instead of reading them as 0, 0', () =>
    expect(() =>
      importGpx(`<gpx><wpt lat="" lon=""/>${track()}</gpx>`),
    ).toThrow('GPX point without coordinates.'));
});
describe('a GPX route', () => {
  const at = (lat: number, lon: number) => `lat="${lat}" lon="${lon}"`;
  const path = (...points: [number, number][]) =>
    `<extensions><x:RoutePointExtension xmlns:x="http://www.garmin.com/xmlschemas/GpxExtensions/v3">${points.map((p) => `<x:rpt ${at(...p)}/>`).join('')}</x:RoutePointExtension></extensions>`;
  it('follows the path Garmin keeps between its points, in order', () =>
    expect(
      importGpx(
        `<gpx><rte><rtept ${at(-23, -46)}>${path([-23.01, -46.02], [-23.02, -46.01])}</rtept><rtept ${at(-23.03, -46)}>${path([-23.04, -46.02])}</rtept><rtept ${at(-23.05, -46)}/></rte></gpx>`,
      ).route.segments,
    ).toEqual([
      [
        [-23, -46],
        [-23.01, -46.02],
        [-23.02, -46.01],
        [-23.03, -46],
        [-23.04, -46.02],
        [-23.05, -46],
      ],
    ]));
  it('joins its points where it has no path', () =>
    expect(
      importGpx(
        `<gpx><rte><rtept ${at(-23, -46)}/><rtept ${at(-23.05, -46)}/></rte></gpx>`,
      ).route.segments,
    ).toEqual([
      [
        [-23, -46],
        [-23.05, -46],
      ],
    ]));
});
describe('names of the points in files', () => {
  const at = (name: string, lat: number) => ({
    name,
    coord: [lat, -43] as [number, number],
  });
  it('calls the ends of a reversed route by their place now', () => {
    const points = [at('Destination', 2), at('Market', 1), at('Start', 0)];
    expect(filename(points)).toBe('start-to-destination.gpx');
    const names = [
      ...generateGpx(route, points, 'x').matchAll(/<wpt [^>]*><name>([^<]*)/g),
    ];
    expect(names.map((m) => m[1])).toEqual(['Start', 'Market', 'Destination']);
  });
  it('names the turning point of a round trip as a stop', () => {
    const points = [
      at('Start', 0),
      at('Destination', 1),
      at('Return to start', 0),
    ];
    const names = [
      ...generateGpx(route, points, 'x').matchAll(/<wpt [^>]*><name>([^<]*)/g),
    ];
    expect(names.map((m) => m[1])).toEqual([
      'Start',
      'Stop 1',
      'Return to start',
    ]);
  });
});
describe('road references', () => {
  it('extracts and deduplicates step references, not guesses from names', () =>
    expect(
      highways([
        step('BR-493; BR 101'),
        step('BR-101'),
        step('RJ-014'),
        step('', 'BR-999 Road'),
      ]),
    ).toEqual(['BR-493', 'BR-101', 'RJ-014']));
  it('flags long possible local sections, excluding ramps and highways', () =>
    expect(
      localSections([
        step(''),
        step('BR-101'),
        step('', 'short', 499),
        { ...step(''), kind: 'off ramp' },
        step('', 'Rodovia Gov. Mário Covas'),
      ]),
    ).toHaveLength(1));
});
describe('GPX 1.1', () => {
  it('exports every geometry point, segments, waypoint names, metadata and XML escapes', () => {
    const s = defaults();
    s.points = [
      { name: 'A < & " test', coord: [-22.9, -43.1] },
      { name: "B ' end", coord: [-23.01, -44.01] },
    ];
    const xml = generateGpx(
      route,
      s.points,
      'Route <& "\'\u0001',
      new Date('2026-01-02T12:00:00Z'),
    );
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.documentElement.namespaceURI).toBe(
      'http://www.topografix.com/GPX/1/1',
    );
    expect(doc.documentElement.getAttribute('version')).toBe('1.1');
    expect(doc.querySelectorAll('trkseg')).toHaveLength(2);
    expect(doc.querySelectorAll('trkpt')).toHaveLength(5);
    expect(doc.querySelectorAll('wpt')).toHaveLength(2);
    expect(doc.querySelector('wpt name')?.textContent).toBe(s.points[0].name);
    expect(doc.querySelector('metadata name')?.textContent).toBe(
      'Route <& "\'',
    );
    expect(doc.querySelector('time')?.textContent).toBe(
      '2026-01-02T12:00:00.000Z',
    );
    // Made by Nautavo: the creator and a link to the site, before the time.
    expect(doc.documentElement.getAttribute('creator')).toBe('Nautavo');
    const link = doc.querySelector('metadata > link');
    expect(link?.getAttribute('href')).toBe('https://nautavo.com/');
    expect(link?.querySelector('text')?.textContent).toBe('Nautavo');
    expect(link?.nextElementSibling?.localName).toBe('time');
    expect(xml).toContain('&amp;');
    expect(xml).toContain('&lt;');
  });
  it('writes the elevation it is given, point by point (#290)', () => {
    const elevations = route.segments.map((segment) =>
      segment.map((_, i) => (i === 0 ? null : 10 + i)),
    );
    const xml = generateGpx(
      route,
      defaults().points,
      'With elevation',
      undefined,
      elevations,
    );
    const eles = [...xml.matchAll(/<ele>([^<]+)<\/ele>/g)].map((m) => +m[1]);
    expect(eles).toEqual(elevations.flat().filter((e) => e !== null));
    expect(generateGpx(route, defaults().points, 'None')).not.toContain(
      '<ele>',
    );
  });
  it('keeps original geometry during import, including separate segments', () => {
    const result = importGpx(generateGpx(route, defaults().points, 'Imported'));
    expect(result.route.segments).toEqual(route.segments);
    expect(result.route.duration).toBeNull();
    expect(result.points[0].coord).toEqual(route.segments[0][0]);
  });
  it('places control points on loops and long straight sections', () => {
    const straight: [number, number][] = Array.from({ length: 400 }, (_, i) => [
      -22.9,
      -43.2 + i * 0.001,
    ]);
    // Out-and-back spur: leaves the straight line and returns to it.
    const spur: [number, number][] = Array.from({ length: 41 }, (_, i) => [
      -22.9 + (20 - Math.abs(20 - i)) * 0.001,
      -43.2 + 0.2,
    ]);
    const track = [...straight.slice(0, 200), ...spur, ...straight.slice(200)];
    const picked = controlIndices(track);
    expect(picked).toContain(220);
    expect(picked.length).toBeLessThanOrEqual(20);
    expect(picked).toEqual([...picked].sort((a, b) => a - b));
    expect(controlIndices(straight).length).toBeGreaterThanOrEqual(3);
  });
  it('does not stack control points on repeated laps', () => {
    // Four passes of an out-and-back road with turnarounds at both ends.
    const road = (n: number) =>
      Array.from({ length: 300 }, (_, i): [number, number] => {
        const x = n % 2 ? 299 - i : i;
        return [
          -22.9 + Math.sin(x / 20) * 0.002 + n * 0.00004,
          -43.2 + x * 3e-4,
        ];
      });
    const flat = [0, 1, 2, 3].flatMap(road);
    const controls = controlIndices(flat);
    expect(controls.length).toBeGreaterThan(0);
    // Start and destination meet on a loop; no control point joins them.
    const all = [0, ...controls, flat.length - 1];
    // No leg spans several laps: editing one point replaces at most 10 km.
    for (const [n, a] of all.slice(0, -1).entries()) {
      const leg = flat.slice(a, all[n + 1] + 1);
      const km = leg.slice(1).reduce((sum, p, i) => sum + meters(leg[i], p), 0);
      expect(km).toBeLessThanOrEqual(10_000);
    }
    for (const a of controls)
      for (const b of all)
        if (a !== b)
          expect(meters(flat[a], flat[b])).toBeGreaterThanOrEqual(150);
  });
  it('returns the track index of every automatic control point', () => {
    const coords = Array.from({ length: 200 }, (_, i) => [
      -22.9 + Math.sin(i / 10) * 0.01,
      -43.2 + i * 0.001,
    ]);
    const result = importGpx(
      `<gpx><trk><trkseg>${coords.map(([lat, lon]) => `<trkpt lat="${lat}" lon="${lon}"/>`).join('')}</trkseg></trk></gpx>`,
    );
    expect(result.indices).toHaveLength(result.points.length);
    result.points.forEach((p, i) =>
      expect(p.coord).toEqual(coords[result.indices![i]]),
    );
    // The interface supplies a localized default for unnamed files.
    expect(result.name).toBe('');
  });
  it.each([
    '<html/>',
    '<gpx><broken>',
    '<gpx/>',
    '<gpx><trk><trkseg><trkpt lat="NaN" lon="0"/><trkpt lat="1" lon="1"/></trkseg></trk></gpx>',
  ])('rejects invalid or empty GPX', (s) =>
    expect(() => importGpx(s)).toThrow(),
  );
  it('uses a safe filename', () =>
    expect(
      filename([
        { name: 'São / Start', coord: null },
        { name: '<End>', coord: null },
      ]),
    ).toBe('sao-start-to-end.gpx'));
});

it('uses a safe custom GPX filename without duplicating its extension', () => {
  const points = defaults().points;
  expect(filename(points, 'Passeio <Alto> & Grumari')).toBe(
    'passeio-alto-grumari.gpx',
  );
  expect(filename(points, '../../Minha Viagem.GPX')).toBe('minha-viagem.gpx');
  expect(filename(points, '   ')).toBe(filename(points));
});
