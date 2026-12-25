import {
  defaults,
  meters,
  type Coord,
  type Route,
  type State,
} from '../../src/core';
import { saveNamedRoute } from '../../src/saved-routes';

/**
 * The made-up routes of the trial (docs/TESTING.md). None follows a road: the
 * line on the map is the one stored here, which no router would answer.
 */
const SAMPLES: {
  name: string;
  from: Coord;
  to: Coord;
  /** How far the line leaves the straight one, in degrees, at `t` of it. */
  aside: (t: number) => number;
}[] = [
  {
    name: 'Exemplo: arco inventado',
    from: [-22.9, -43.3],
    to: [-22.9, -43.1],
    aside: (t) => 0.06 * Math.sin(Math.PI * t),
  },
  {
    name: 'Exemplo: onda inventada',
    from: [-22.97, -43.4],
    to: [-22.83, -43.17],
    aside: (t) => 0.025 * Math.sin(4 * Math.PI * t),
  },
  {
    name: 'Exemplo: zigue-zague inventado',
    from: [-23.55, -46.7],
    to: [-23.55, -46.56],
    aside: (t) => 0.02 * Math.abs(((t * 6) % 2) - 1),
  },
];
const STEPS = 200;

function made({ name, from, to, aside }: (typeof SAMPLES)[number]) {
  const line = Array.from({ length: STEPS + 1 }, (_, i): Coord => {
    const t = i / STEPS;
    return [
      +(from[0] + (to[0] - from[0]) * t + aside(t)).toFixed(6),
      +(from[1] + (to[1] - from[1]) * t).toFixed(6),
    ];
  });
  const distance = line
    .slice(1)
    .reduce((sum, coord, i) => sum + meters(line[i], coord), 0);
  const ends: Coord[] = [line[0], line.at(-1)!];
  const state: State = {
    ...defaults(),
    name,
    points: [
      { name: 'Início inventado', coord: ends[0] },
      { name: 'Destino inventado', coord: ends[1] },
    ],
  };
  const route: Route = {
    segments: [line],
    steps: [],
    distance,
    duration: distance / 14,
    provider: 'Exemplo',
    snapped: ends,
  };
  return { state, route };
}

/** Puts them in an empty library, so there is something to open. */
export async function saveSamples(): Promise<void> {
  for (const sample of SAMPLES) {
    const { state, route } = made(sample);
    await saveNamedRoute(state, route);
  }
}
