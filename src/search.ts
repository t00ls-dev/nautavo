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
import { json, pause, RequestQueue, request } from './http';
const searching = new RequestQueue(1100);
export interface SearchResult {
  display_name: string;
  lat: string;
  lon: string;
}
const cache = new Map<string, SearchResult[]>();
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
): Promise<unknown> {
  const query = geocodeQuery(kind, params) ?? params;
  return json(`${serverUrl(base)}/${kind}?${query}`, 'nominatim');
}
export async function searchAddress(
  query: string,
  base: string,
): Promise<SearchResult[]> {
  const key = `${base}:${searchText(query)}`;
  if (cache.has(key)) return cache.get(key)!;
  return nominatim(async () => {
    if (cache.has(key)) return cache.get(key)!;
    const params = new URLSearchParams({
      q: query,
      format: 'jsonv2',
      limit: '5',
      'accept-language': 'en',
    });
    const d = await geocode('search', params, base);
    if (!Array.isArray(d))
      throw new Error('The search server returned an invalid response.');
    // Each entry is untrusted, as Photon's are: an incomplete one is
    // dropped and the rest shown (#459).
    const results = d.flatMap(nominatimResult);
    keep(cache, key, results);
    return results;
  });
}
/** A Nominatim search entry with a text name and a valid position, or none. */
function nominatimResult(entry: unknown): SearchResult[] {
  const e = entry as Partial<Record<keyof SearchResult, unknown>> | null;
  // A blank text is no coordinate (Number('') is 0).
  const degrees = (value: unknown) =>
    typeof value === 'string' && value.trim() ? Number(value) : NaN;
  const at: unknown = [degrees(e?.lat), degrees(e?.lon)];
  return typeof e?.display_name === 'string' &&
    e.display_name.trim() &&
    validCoord(at)
    ? [{ display_name: e.display_name, lat: String(e.lat), lon: String(e.lon) }]
    : [];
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
const photonCache = new Map<string, SearchResult[]>();
/** Photon's GeoJSON answer, untrusted: every field is checked before use. */
interface PhotonResponse {
  features?: ({
    geometry?: { type?: unknown; coordinates?: unknown };
    properties?: Record<string, unknown>;
  } | null)[];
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
  if (photonCache.has(key)) return photonCache.get(key)!;
  return photonQueue.run(async () => {
    signal.throwIfAborted();
    if (photonCache.has(key)) return photonCache.get(key)!;
    const url = new URL(`${serverUrl(base)}/api/`);
    url.search = new URLSearchParams({
      q: query.trim(),
      limit: '5',
      lat: String(bias[0]),
      lon: String(bias[1]),
    }).toString();
    const response = await request(url, 8000, { signal, service: 'photon' });
    if (!response.ok) throw new Error('Photon unavailable');
    const data = (await response.json()) as PhotonResponse | null;
    if (!Array.isArray(data?.features))
      throw new Error('Invalid Photon response');
    const results: SearchResult[] = [];
    for (const feature of data.features.slice(0, 5)) {
      const coords: unknown = feature?.geometry?.coordinates;
      const lonLat: unknown[] = Array.isArray(coords) ? coords : [];
      const at: unknown = [lonLat[1], lonLat[0]];
      const p = feature?.properties;
      if (
        feature?.geometry?.type !== 'Point' ||
        !validCoord(at) ||
        !p ||
        typeof p.name !== 'string'
      )
        continue;
      const name = [
        ...new Set(
          [p.name, p.street, p.city, p.state, p.country].filter(
            (v): v is string => typeof v === 'string' && v !== '',
          ),
        ),
      ].join(', ');
      results.push({
        display_name: name,
        lat: String(at[0]),
        lon: String(at[1]),
      });
    }
    signal.throwIfAborted();
    keep(photonCache, key, results);
    return results;
  });
}
