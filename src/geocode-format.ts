// The site's Nominatim proxy (docs/NETWORK.md): its
// paths, the one host it asks and the parameters it passes on, shared by the
// page (src/search.ts) and the Worker (src/geocode.ts). Runtime imports keep
// their extension: the Worker's code loads this file.

/** The only Nominatim server the proxy asks; no request names another. */
export const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
/** Where the Worker answers searches (`/search`) and reverse lookups. */
export const GEOCODE_PATH = '/api/geocode';
export type GeocodeKind = 'search' | 'reverse';
export const GEOCODE_KINDS: readonly GeocodeKind[] = ['search', 'reverse'];

/** The longest search text passed on, in characters. */
const QUERY_LENGTH = 255;
/** An `accept-language` value: a language tag, such as `en` or `pt-BR`. */
const LANGUAGE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;

/** `value` as an integer from `min` to `max`, else null. */
function integer(value: string, min: number, max: number): number | null {
  const number = Number(value);
  return /^\d+$/.test(value) && number >= min && number <= max ? number : null;
}

/** `value` as a coordinate within ±`limit`, at the 6 decimals of links. */
function coordinate(value: string | null, limit: number): string | null {
  const number = Number(value);
  return value?.trim() && Number.isFinite(number) && Math.abs(number) <= limit
    ? number.toFixed(6)
    : null;
}

/** `value` as an area to prefer (west, south, east, north), in whole degrees
 * only: any finer would tell where the map is. Null when it is no such area. */
function area(value: string): string | null {
  if (!/^-?\d{1,3}(,-?\d{1,3}){3}$/.test(value)) return null;
  const [west, south, east, north] = value.split(',').map(Number);
  const valid = west >= -180 && east <= 180 && south >= -90 && north <= 90;
  return valid && west < east && south < north
    ? [west, south, east, north].join()
    : null;
}

/** A search text as one cache entry holds it: trimmed, single-spaced and in
 * lower case, as the page's own cache compares searches. */
export const searchText = (query: string): string =>
  query.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * The query Nominatim is asked for `kind` from the parameters the page sent:
 * only the listed ones, normalized and in a fixed order, so equal searches
 * share one cache entry; any other parameter is dropped. Null when one it
 * needs is missing or malformed.
 */
export function geocodeQuery(
  kind: GeocodeKind,
  params: URLSearchParams,
): URLSearchParams | null {
  const language = params.get('accept-language') ?? 'en';
  if (!LANGUAGE.test(language)) return null;
  if (kind === 'search') {
    const q = searchText(params.get('q') ?? '');
    const limit = integer(params.get('limit') ?? '5', 1, 10);
    if (!q || q.length > QUERY_LENGTH || limit === null) return null;
    const preferred = params.get('viewbox');
    const viewbox = preferred === null ? '' : area(preferred);
    if (viewbox === null) return null;
    return new URLSearchParams({
      q,
      format: 'jsonv2',
      limit: String(limit),
      'accept-language': language,
      // The parts of each address, which its number is known by.
      addressdetails: '1',
      ...(viewbox && { viewbox }),
    });
  }
  const lat = coordinate(params.get('lat'), 90);
  const lon = coordinate(params.get('lon'), 180);
  const zoom = integer(params.get('zoom') ?? '18', 0, 18);
  if (lat === null || lon === null || zoom === null) return null;
  return new URLSearchParams({
    lat,
    lon,
    format: 'jsonv2',
    zoom: String(zoom),
    'accept-language': language,
  });
}
