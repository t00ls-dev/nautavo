import {
  CHANNELS,
  type Channel,
  type Coord,
  type ParsedTrack,
} from '../src/core';

// What a GPX or a TCX says, read in the plainest way: each value is searched
// for from its point, one tag after the other, as src/core.ts did before it
// walked through each point once. Too slow for a long file, and kept as what
// that walk must agree with (track-readers.test.ts).

const all = (node: Document | Element, tag: string) =>
  Array.from(node.getElementsByTagNameNS('*', tag));
const child = (e: Element | undefined, tag: string) =>
  Array.from(e?.children ?? []).find((c) => c.localName === tag);
const textOf = (e: Element | undefined) => e?.textContent.trim() ?? '';

const LIMITS: Record<Channel, [number, number]> = {
  hr: [20, 250],
  cadence: [0, 255],
  power: [0, 3000],
  balance: [0, 100],
  temperature: [-60, 70],
  speed: [0, 100],
};
/** Each reading is the first of its texts that is not blank. */
function readings(texts: Partial<Record<Channel, string[]>>) {
  const values: Partial<Record<Channel, number>> = {};
  for (const channel of CHANNELS) {
    const text = texts[channel]?.find((text) => text);
    const value = text ? Number(text) : NaN;
    const [low, high] = LIMITS[channel];
    if (value >= low && value <= high && Number.isFinite(value))
      values[channel] = value;
  }
  return values;
}
function elevation(text: string): number | null {
  const value = text ? Number(text) : NaN;
  return value > -500 && value < 9000 ? value : null;
}
function time(text: string): number | null {
  const value = text ? Date.parse(text) : NaN;
  return Number.isNaN(value) ? null : value;
}
function valid(lat: string, lon: string, format: string): Coord {
  const at: Coord = [Number(lat), Number(lon)];
  if (!(Math.abs(at[0]) <= 90 && Math.abs(at[1]) <= 180))
    throw new Error(`The ${format} contains invalid coordinates.`);
  return at;
}

function gpx(doc: Document): ParsedTrack {
  const first = (e: Element, tag: string) => textOf(all(e, tag)[0]);
  const name = (e: Element | undefined) => textOf(child(e, 'name'));
  const coord = (e: Element) => {
    const [lat, lon] = ['lat', 'lon'].map((a) => e.getAttribute(a) ?? '');
    if (!lat.trim() || !lon.trim())
      throw new Error('GPX point without coordinates.');
    return valid(lat, lon, 'GPX');
  };
  const lines = (line: string, point: string) =>
    all(doc, line)
      .map((e) => all(e, point))
      .filter((points) => points.length >= 2);
  const tracks = lines('trkseg', 'trkpt');
  const routes = tracks.length ? [] : lines('rte', 'rtept');
  const segments = tracks.length
    ? tracks
    : routes.map((points) => points.flatMap((p) => [p, ...all(p, 'rpt')]));
  const named = (e: Element) => ({ name: name(e), coord: coord(e) });
  return {
    format: 'GPX',
    name:
      name(all(doc, 'metadata')[0]) ||
      name(doc.documentElement) ||
      name(all(doc, 'trk')[0]) ||
      name(all(doc, 'rte')[0]),
    segments: segments.map((s) => s.map(coord)),
    elevations: segments.map((s) => s.map((p) => elevation(first(p, 'ele')))),
    recorded: segments.map((s) =>
      s.map((p) => ({
        time: time(first(p, 'time')),
        values: readings({
          hr: [first(p, 'hr')],
          cadence: [first(p, 'cad')],
          power: [first(p, 'power'), first(p, 'PowerInWatts')],
          temperature: [first(p, 'atemp'), first(p, 'wtemp')],
          speed: [first(p, 'speed')],
        }),
      })),
    ),
    waypoints: all(doc, 'wpt').map(named),
    ...(routes.length && {
      routeEnds: [routes[0][0], routes.at(-1)!.at(-1)!].map(named),
    }),
  };
}

function tcx(doc: Document): ParsedTrack {
  const first = (e: Element | undefined, tag: string) =>
    e ? textOf(all(e, tag)[0]) : '';
  const position = (e: Element) => {
    const at = child(e, 'Position');
    const lat = textOf(child(at, 'LatitudeDegrees'));
    const lon = textOf(child(at, 'LongitudeDegrees'));
    return lat && lon ? valid(lat, lon, 'TCX') : null;
  };
  const placed = (points: Element[]) =>
    points.flatMap((e) => {
      const coord = position(e);
      return coord ? [{ e, coord }] : [];
    });
  const tracks = all(doc, 'Track')
    .map((track) => placed(all(track, 'Trackpoint')))
    .filter((points) => points.length >= 2);
  return {
    format: 'TCX',
    name: textOf(child(all(doc, 'Course')[0], 'Name')),
    segments: tracks.map((s) => s.map(({ coord }) => coord)),
    elevations: tracks.map((s) =>
      s.map(({ e }) => elevation(textOf(child(e, 'AltitudeMeters')))),
    ),
    recorded: tracks.map((s) =>
      s.map(({ e }) => ({
        time: time(textOf(child(e, 'Time'))),
        values: readings({
          hr: [first(child(e, 'HeartRateBpm'), 'Value')],
          cadence: [first(e, 'Cadence')],
          power: [first(child(e, 'Extensions'), 'Watts')],
          speed: [first(child(e, 'Extensions'), 'Speed')],
        }),
      })),
    ),
    waypoints: placed(all(doc, 'CoursePoint')).map(({ e, coord }) => ({
      name: textOf(child(e, 'Name')),
      coord,
    })),
  };
}

export function referenceTrack(xml: string): ParsedTrack {
  // A byte order mark is no part of the text, and some files start with spaces.
  const text = xml.replace(/^\ufeff/, '').trimStart();
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const root = doc.querySelector('parsererror')
    ? ''
    : doc.documentElement.localName;
  if (root === 'gpx') return gpx(doc);
  if (root === 'TrainingCenterDatabase') return tcx(doc);
  throw new Error('This file is not a valid GPX, TCX or FIT file.');
}
