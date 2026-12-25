import { meters, type Coord } from '../../src/core';
import { DEFAULT_WEATHER_URL } from '../../src/open-meteo-budget';
import {
  GEOCODE_PATH,
  NOMINATIM_URL,
  type GeocodeKind,
} from '../../src/geocode-format';
import { WEATHER_VARIABLES } from '../../src/open-meteo';
import { encodePolyline } from '../../src/road-attributes';
import { decodePolyline } from '../../src/routing';
import {
  OSRM_PATH,
  OSRM_URL,
  VALHALLA_PATH,
  VALHALLA_URL,
} from '../../src/routing-proxy-format';
import { defaultPhotonUrl } from '../../src/search';

// The services of the trial (docs/TESTING.md), made up in the page itself:
// what a person types or marks leaves neither for a service nor for the
// trial's own server. Only the map's files are real. The trial's security
// policy refuses the services too (scripts/build-react.mjs).

/** The places every search finds, or those whose name has what was typed. */
const PLACES: { name: string; coord: Coord }[] = [
  { name: 'Farol Inventado', coord: [-22.985, -43.205] },
  { name: 'Praça do Exemplo', coord: [-22.91, -43.18] },
  { name: 'Estação Fictícia', coord: [-22.895, -43.23] },
  { name: 'Mirante Simulado', coord: [-22.955, -43.275] },
  { name: 'Porto Imaginário', coord: [-22.89, -43.12] },
];
const NOTE = 'Lugar fictício do protótipo';
const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function found(query: string) {
  const matching = PLACES.filter(({ name }) =>
    plain(name).includes(plain(query.trim())),
  );
  return matching.length ? matching : PLACES;
}

/** A made-up road: a wave that follows no street. */
function road(from: Coord, to: Coord): Coord[] {
  const [lat, lon] = [to[0] - from[0], to[1] - from[1]];
  return Array.from({ length: 81 }, (_, i) => {
    const t = i / 80;
    const aside =
      0.08 * Math.sin(Math.PI * t) + 0.03 * Math.sin(6 * Math.PI * t);
    return [from[0] + lat * t - lon * aside, from[1] + lon * t + lat * aside];
  });
}
const length = (line: Coord[]) =>
  line.slice(1).reduce((sum, at, i) => sum + meters(line[i], at), 0);
/** Seconds to go `distance` meters, at some 50 km/h. */
const time = (distance: number) => distance / 14;
/** The roads between the points of a route, with their lengths. */
const legs = (points: Coord[]) =>
  points.slice(1).map((to, i) => {
    const line = road(points[i], to);
    return { line, distance: length(line) };
  });
const total = (roads: ReturnType<typeof legs>) =>
  roads.reduce((sum, { distance }) => sum + distance, 0);

/** Valhalla's answer that goes by `roads`, one leg each. */
const trip = (roads: ReturnType<typeof legs>) => ({
  trip: {
    status: 0,
    summary: { length: total(roads) / 1000, time: time(total(roads)) },
    legs: roads.map(({ line, distance }) => ({
      shape: encodePolyline(line),
      maneuvers: [
        {
          type: 1,
          street_names: ['Rua inventada'],
          length: distance / 1000,
          time: time(distance),
          begin_shape_index: 0,
        },
        { type: 4, length: 0, time: 0, begin_shape_index: line.length - 1 },
      ],
    })),
  },
});
function valhalla({ searchParams }: URL) {
  const { locations } = JSON.parse(searchParams.get('json')!) as {
    locations: { lat: number; lon: number }[];
  };
  return trip(legs(locations.map(({ lat, lon }) => [lat, lon])));
}
const traced = (body: string) =>
  decodePolyline(
    (JSON.parse(body) as { encoded_polyline: string }).encoded_polyline,
  );
/** The road under a track: some 11 m north of it, so aligning it shows. */
function traceRoute(_: URL, body: string) {
  const line = traced(body).map(([lat, lon]): Coord => [lat + 1e-4, lon]);
  return trip([{ line, distance: length(line) }]);
}
/** What a road is made of, a few kinds one after the other. */
const EDGES = [
  { surface: 'paved_smooth', shoulder: true },
  { surface: 'paved', bridge: true },
  { surface: 'gravel' },
  { surface: 'paved', end_node: { type: 'toll_booth' } },
  { surface: 'compacted' },
];
function traceAttributes(_: URL, body: string) {
  const line = traced(body);
  const share = Math.max(1, Math.ceil((line.length - 1) / EDGES.length));
  const edges = EDGES.slice(0, Math.ceil((line.length - 1) / share));
  return {
    edges: edges.map((edge, i) => ({
      ...edge,
      length: length(line.slice(i * share, (i + 1) * share + 1)) / 1000,
    })),
    matched_points: line.map((_at, i) => {
      const edge = Math.min(Math.floor(i / share), edges.length - 1);
      return {
        type: 'matched',
        edge_index: edge,
        distance_along_edge: Math.min(1, (i - edge * share) / share),
      };
    }),
  };
}
function osrm({ pathname }: URL) {
  const kind = pathname.includes('/match/') ? 'matchings' : 'routes';
  const points = pathname
    .split('/driving/')[1]
    .split(';')
    .map((point): Coord => {
      const [lon, lat] = point.split(',').map(Number);
      return [lat, lon];
    });
  const roads = legs(points);
  const lonLat = ([lat, lon]: Coord) => [lon, lat];
  return {
    code: 'Ok',
    waypoints: points.map((at) => ({ location: lonLat(at), distance: 0 })),
    [kind]: [
      {
        distance: total(roads),
        duration: time(total(roads)),
        geometry: {
          coordinates: roads.flatMap(({ line }) => line.map(lonLat)),
        },
        legs: roads.map(({ distance }) => ({
          steps: [
            { name: 'Rua inventada', distance, duration: time(distance) },
          ],
        })),
      },
    ],
  };
}
const photon = ({ searchParams }: URL) => ({
  features: found(searchParams.get('q')!).map(({ name, coord }) => ({
    geometry: { type: 'Point', coordinates: [coord[1], coord[0]] },
    properties: { name, city: NOTE },
  })),
});
const nominatim = (kind: GeocodeKind, { searchParams }: URL) => {
  const entry = (name: string, [lat, lon]: Coord) => ({
    display_name: `${name}, ${NOTE}`,
    lat: String(lat),
    lon: String(lon),
  });
  return kind === 'search'
    ? found(searchParams.get('q')!).map(({ name, coord }) => entry(name, coord))
    : entry('Rua inventada', [
        Number(searchParams.get('lat')),
        Number(searchParams.get('lon')),
      ]);
};
/** The same mild weather at every hour, a little warmer at each place. */
function forecast({ searchParams }: URL) {
  const HOUR = 3600;
  const at = (name: string) =>
    Date.parse(`${searchParams.get(name)}:00Z`) / 1000;
  const start = at('start_hour');
  const hours = Array.from(
    { length: (at('end_hour') - start) / HOUR + 1 },
    (_, i) => start + i * HOUR,
  );
  const places = searchParams.get('latitude')!.split(',');
  return places.map((_, place) => {
    const values: Record<keyof typeof WEATHER_VARIABLES, number> = {
      temperature: 22 + place,
      probability: 10,
      precipitation: 0,
      code: place % 3,
      wind: 12,
      windDirection: 90,
      gusts: 20,
      visibility: 20_000,
      uv: 4,
    };
    return {
      utc_offset_seconds: 0,
      hourly: {
        time: hours,
        ...Object.fromEntries(
          Object.entries(WEATHER_VARIABLES).map(([name, field]) => [
            field,
            hours.map(() => values[name as keyof typeof values]),
          ]),
        ),
      },
    };
  });
}
/** Two rounded hills between the parallels and the meridians. */
const elevation = ({ searchParams }: URL) => {
  const [lat, lon] = ['latitude', 'longitude'].map((name) =>
    searchParams.get(name)!.split(',').map(Number),
  );
  return {
    elevation: lat.map((at, i) =>
      Math.round(120 + 60 * Math.sin(at * 90) + 60 * Math.sin(lon[i] * 70)),
    ),
  };
};

/** Each service by the start of its addresses, the site's proxies first. A
 * trace is told from a route by its own path, so it comes before it. */
const SERVICES: [
  address: string,
  answer: (url: URL, body: string) => unknown,
][] = [
  ...[GEOCODE_PATH, NOMINATIM_URL].flatMap((server) =>
    (['search', 'reverse'] as const).map((kind): (typeof SERVICES)[number] => [
      `${server}/${kind}`,
      (url) => nominatim(kind, url),
    ]),
  ),
  [OSRM_PATH, osrm],
  [OSRM_URL, osrm],
  ...[VALHALLA_PATH, VALHALLA_URL].flatMap((server): typeof SERVICES => [
    [`${server}/trace_route`, traceRoute],
    [`${server}/trace_attributes`, traceAttributes],
    [server, valhalla],
  ]),
  [defaultPhotonUrl, photon],
  [`${DEFAULT_WEATHER_URL}/v1/elevation`, elevation],
  [DEFAULT_WEATHER_URL, forecast],
];
/** Milliseconds a made-up service takes. */
const DELAY = 350;

/** Answers the services here from now on; the rest of `fetch` is as it was. */
export function simulateServices(): void {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(
      input instanceof Request ? input.url : input,
      location.href,
    );
    const service = SERVICES.find(([address]) =>
      url.href.startsWith(new URL(address, location.href).href),
    );
    if (!service) return real(input, init);
    await new Promise((resolve) => setTimeout(resolve, DELAY));
    init?.signal?.throwIfAborted();
    const { body } = init ?? {};
    return Response.json(service[1](url, typeof body === 'string' ? body : ''));
  };
}
