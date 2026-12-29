import {
  type FoundPlace,
  houseNumbers,
  rankPlaces,
  type SearchResult,
} from './places';
import type { View } from './default-view';
import { REGION_PATH, regionView } from './region';
import { type Coord, meters, serverUrl, validCoord } from './core';
import {
  PREFERENCE,
  readPreference,
  readSession,
  SESSION,
  writePreference,
  writeSession,
} from './preferences';
import { geocodeQuery, searchText, type GeocodeKind } from './geocode-format';
import { devicePosition } from './location';
import { json, pause, RequestQueue, request, ServerError } from './http';
export type { SearchResult };
/** A Nominatim answer, with its address where it has one. */
interface FoundEntry {
  result: SearchResult;
  place: FoundPlace | null;
}
const searching = new RequestQueue(1100);
/** The address search on its way to the server, ended if another is asked for
 * once it was left. */
let sent: { key: string; wanted: () => boolean; end: () => void } | null = null;
/** Answers are kept as they came and ranked each time: the map moves, and the
 * device does. */
const cache = new Map<string, FoundEntry[]>();
const placeNames = new Map<string, string | null>();
/** Keeps an answer in page memory, dropping the oldest of 100. */
function keep<T>(answers: Map<string, T>, key: string, answer: T) {
  answers.set(key, answer);
  if (answers.size > 100) answers.delete(answers.keys().next().value!);
}
/** Runs a Nominatim request in its queue, spaced across this browser's tabs
 * (the proxy also spaces them across every browser). */
function nominatim<T>(
  run: () => Promise<T>,
  isCurrent?: () => boolean,
): Promise<T> {
  return searching.run(async () => {
    const spaced = async () => {
      // Coordinate tabs where Web Locks is available. No location data stored.
      const last = Number(readPreference(PREFERENCE.lastSearch) || 0);
      await pause(Math.max(0, 1100 - (Date.now() - last)));
      if (isCurrent && !isCurrent())
        throw new DOMException('Cancelled', 'AbortError');
      writePreference(PREFERENCE.lastSearch, String(Date.now()));
      return run();
    };
    return navigator.locks
      ? navigator.locks.request('nautavo-nominatim', spaced)
      : spaced();
  }, isCurrent);
}
/**
 * Nominatim's answer for `kind`, asked through the site's proxy
 * (src/geocode.ts, by `json`), which spaces requests worldwide and caches
 * answers, with one direct request when the proxy itself fails. Another
 * server than the default one is asked directly.
 */
function geocode(
  kind: GeocodeKind,
  params: URLSearchParams,
  base: string,
  signal?: AbortSignal,
): Promise<unknown> {
  const query = geocodeQuery(kind, params) ?? params;
  return json(`${serverUrl(base)}/${kind}?${query}`, 'nominatim', signal);
}
/** Half the side of the area an address search prefers, in degrees. */
const AREA = 1;
/**
 * The area round `center` that Nominatim puts first, leaving nothing else out:
 * whole degrees, which tell a region and not where the map is.
 */
function areaRound([lat, lon]: Coord): string {
  const [y, x] = [Math.round(lat), Math.round(lon)];
  const within = (degrees: number, limit: number) =>
    Math.min(limit, Math.max(-limit, degrees));
  return [
    within(x - AREA, 180),
    within(y - AREA, 90),
    within(x + AREA, 180),
    within(y + AREA, 90),
  ].join();
}
/**
 * The addresses Nominatim finds, asked for only by Enter or a button. What is
 * near `center` comes first; with `elsewhere`, the area is not sent and the
 * rest of the world comes first. When `isCurrent` says it was left behind, a
 * search still waiting its turn is dropped, unsent, and one already sent is
 * ended as another is asked for. The spacing between requests stays.
 */
export async function searchAddress(
  query: string,
  base: string,
  center?: Coord,
  elsewhere = false,
  isCurrent?: () => boolean,
): Promise<SearchResult[]> {
  const viewbox = center ? areaRound(center) : '';
  const key = JSON.stringify([base, searchText(query), viewbox, elsewhere]);
  if (sent && sent.key !== key && !sent.wanted()) sent.end();
  const found =
    cache.get(key) ??
    (await nominatim(async () => {
      if (cache.has(key)) return cache.get(key)!;
      const params = new URLSearchParams({
        q: query,
        format: 'jsonv2',
        limit: '5',
        'accept-language': 'en',
        ...(viewbox && !elsewhere && { viewbox }),
      });
      const controller = new AbortController();
      const flight = {
        key,
        wanted: isCurrent ?? (() => true),
        end: () => controller.abort(),
      };
      sent = flight;
      const d = await geocode(
        'search',
        params,
        base,
        controller.signal,
      ).finally(() => {
        if (sent === flight) sent = null;
      });
      if (!Array.isArray(d))
        throw new Error('The search server returned an invalid response.');
      // Each entry is untrusted, as Photon's are: an incomplete one is
      // dropped and the rest shown (#459).
      const entries = d.flatMap(nominatimResult);
      keep(cache, key, entries);
      return entries;
    }, isCurrent));
  const places = found.flatMap(({ place }) => (place ? [place] : []));
  const bare = found.flatMap(({ result, place }) => (place ? [] : [result]));
  // A result without address parts cannot confirm a house number. Keep
  // structured addresses ranked even when another entry lacks their parts.
  if (bare.length && !houseNumbers(query).length)
    return found.map(({ result }) => result);
  return [
    ...rankPlaces(query, places, center, elsewhere, devicePosition()),
    ...bare.map((result) => ({ ...result, approximate: true })),
  ];
}
/** The text of `record` under the first of `keys` that has one. */
function textOf(record: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}
/** A Nominatim search entry with a text name and a valid position, or none,
 * and its address when the answer has it. */
function nominatimResult(entry: unknown): FoundEntry[] {
  const e = (entry ?? {}) as Record<string, unknown>;
  // A blank text is no coordinate (Number('') is 0).
  const degrees = (value: unknown) =>
    typeof value === 'string' && value.trim() ? Number(value) : NaN;
  const at: unknown = [degrees(e.lat), degrees(e.lon)];
  const display_name = textOf(e, 'display_name');
  if (!display_name || !validCoord(at)) return [];
  const result = { display_name, lat: String(e.lat), lon: String(e.lon) };
  if (!e.address || typeof e.address !== 'object')
    return [{ result, place: null }];
  const address = e.address as Record<string, unknown>;
  const place: FoundPlace = {
    coord: at,
    name: textOf(e, 'name'),
    street: textOf(address, 'road', 'pedestrian', 'footway'),
    number: textOf(address, 'house_number'),
    district: textOf(address, 'suburb', 'neighbourhood', 'quarter'),
    city: textOf(address, 'city', 'town', 'village', 'municipality'),
    state: textOf(address, 'state'),
    country: textOf(address, 'country'),
    countryCode: textOf(address, 'country_code'),
    kind:
      e.category === 'highway' && Number(e.place_rank) <= 27
        ? 'street'
        : Number(e.place_rank) <= 16
          ? 'region'
          : 'place',
  };
  return [{ result, place }];
}
/** A search result's name for a route point: its first two parts. */
export const shortName = (displayName: string): string =>
  displayName.split(',').slice(0, 2).join(',').slice(0, 240);
/** A place found farther than this does not name the point (meters). */
const PLACE_HERE = 300;
/**
 * The name of the street or place at `coord`, or null when there is none
 * near it. Asked once, only for a named point the user moved; a request
 * still waiting is dropped when `isCurrent` says the point moved again.
 */
export async function placeName(
  coord: Coord,
  base: string,
  isCurrent: () => boolean,
): Promise<string | null> {
  const [lat, lon] = coord.map((n) => n.toFixed(6));
  const key = `${base}:${lat},${lon}`;
  const known = placeNames.get(key);
  if (known !== undefined) return known;
  if (sent && !sent.wanted()) sent.end();
  return nominatim(async () => {
    const params = new URLSearchParams({
      lat,
      lon,
      format: 'jsonv2',
      // Streets, without house numbers or the shop that happens to be there.
      zoom: '17',
      'accept-language': 'en',
    });
    const d = (await geocode(
      'reverse',
      params,
      base,
    )) as Partial<SearchResult> | null;
    const at: unknown = [Number(d?.lat), Number(d?.lon)];
    const name =
      typeof d?.display_name === 'string' &&
      validCoord(at) &&
      meters(at, coord) <= PLACE_HERE
        ? shortName(d.display_name).trim() || null
        : null;
    keep(placeNames, key, name);
    return name;
  }, isCurrent);
}

// One attempt per tab session, including failures. Only the coarse result lives in memory.
let regionAttempt: Promise<View | null> | undefined;
/** The approximate region from the site's own Worker (src/region.ts). */
export function approximateRegion(enabled: boolean): Promise<View | null> {
  if (!enabled) return Promise.resolve(null);
  if (regionAttempt) return regionAttempt;
  regionAttempt = (async () => {
    // Memory still limits attempts if storage is blocked.
    if (readSession(SESSION.regionAttempted)) return null;
    writeSession(SESSION.regionAttempted, 'true');
    try {
      const response = await request(REGION_PATH, 3000, { noStore: true });
      if (response.status !== 200) return null;
      return regionView(await response.json());
    } catch {
      return null;
    }
  })();
  return regionAttempt;
}

export const defaultPhotonUrl = 'https://photon.komoot.io';
const photonQueue = new RequestQueue(1000);
const photonCache = new Map<string, FoundPlace[]>();
/** Photon's GeoJSON answer, untrusted: every field is checked before use. */
interface PhotonResponse {
  features?: ({
    geometry?: { type?: unknown; coordinates?: unknown };
    properties?: Record<string, unknown>;
  } | null)[];
}
/** Enough to sort by the address asked for; at most five are shown. */
const PHOTON_LIMIT = 10;
/** What Photon calls a city and anything larger. */
const REGIONS = ['city', 'county', 'state', 'country'];
/** One of Photon's places, or none when it is incomplete. A plain address has
 * no name of its own. */
function photonPlace(
  feature: NonNullable<PhotonResponse['features']>[number],
): FoundPlace[] {
  const coords: unknown = feature?.geometry?.coordinates;
  const lonLat: unknown[] = Array.isArray(coords) ? coords : [];
  const at: unknown = [lonLat[1], lonLat[0]];
  const p = feature?.properties;
  if (feature?.geometry?.type !== 'Point' || !validCoord(at) || !p) return [];
  const name = textOf(p, 'name');
  const street = textOf(p, 'street');
  if (!name && !street) return [];
  const type = textOf(p, 'type');
  return [
    {
      coord: at,
      name,
      street,
      number: textOf(p, 'housenumber'),
      district: textOf(p, 'district', 'locality'),
      city: textOf(p, 'city', 'county'),
      state: textOf(p, 'state'),
      country: textOf(p, 'country'),
      countryCode: textOf(p, 'countrycode'),
      kind:
        type === 'street'
          ? 'street'
          : REGIONS.includes(type)
            ? 'region'
            : 'place',
    },
  ];
}
/** Serialized, cancellable search-as-you-type. Bias is deliberately city-scale. */
export async function photonSearch(
  query: string,
  base: string,
  center: Coord,
  signal: AbortSignal,
): Promise<SearchResult[]> {
  const bias = center.map((n) => Math.round(n * 10) / 10);
  const key = JSON.stringify([base, query.trim().toLowerCase(), bias]);
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
  const ranked = (places: FoundPlace[]) =>
    rankPlaces(query, places, center, false, devicePosition());
  if (photonCache.has(key)) return ranked(photonCache.get(key)!);
  return photonQueue.run(async () => {
    signal.throwIfAborted();
    if (photonCache.has(key)) return ranked(photonCache.get(key)!);
    const url = new URL(`${serverUrl(base)}/api/`);
    url.search = new URLSearchParams({
      q: query.trim(),
      limit: String(PHOTON_LIMIT),
      lat: String(bias[0]),
      lon: String(bias[1]),
    }).toString();
    const response = await request(url, 8000, { signal, service: 'photon' });
    if (!response.ok) throw new ServerError(response.status);
    const data = (await response.json()) as PhotonResponse | null;
    if (!Array.isArray(data?.features))
      throw new Error('Invalid Photon response');
    const places = data.features.slice(0, PHOTON_LIMIT).flatMap(photonPlace);
    signal.throwIfAborted();
    keep(photonCache, key, places);
    return ranked(places);
  });
}
