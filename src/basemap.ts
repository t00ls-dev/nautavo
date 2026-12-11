import type {
  LayerSpecification,
  Map as GLMap,
  SourceSpecification,
  StyleSpecification,
} from 'maplibre-gl';
import {
  countRequest,
  reportFailure,
  reportResponse,
  reportResult,
  type ServiceId,
} from './service-status';
import { TERRAIN_MAXZOOM, TERRAIN_PATH, TERRAIN_URL } from './terrain-format';

/**
 * One vector base map for the planner and the navigation map: OpenFreeMap's
 * public style, with topographic shading and contours or satellite imagery
 * composed on the device. No source needs an account or key.
 */
export type BaseLayer = 'standard' | 'topographic' | 'satellite';

export interface MapCredit {
  text: string;
  url: string;
}

/** OpenFreeMap's public vector style (#140). */
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
/** EOxCloudless imagery is published up to zoom 14 (about 10 m). */
const SATELLITE_MAXZOOM = 14;
const eox = 'https://tiles.maps.eox.at/wmts/1.0.0/';

/** The latest edition EOX publishes, the most recent imagery it has. */
export const SATELLITE_URL = `${eox}s2cloudless-2025_3857/default/GoogleMapsCompatible/{z}/{y}/{x}.jpg`;

/** Without the style, the route and markers draw on this background. */
export const NEUTRAL_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#e9ece9' },
    },
  ],
};

/** Credits of the vector map itself, shown on both maps. */
export const vectorCredits: MapCredit[] = [
  { text: 'MapLibre GL JS', url: 'https://maplibre.org/' },
  { text: 'OpenFreeMap', url: 'https://openfreemap.org/' },
  { text: '© OpenMapTiles', url: 'https://www.openmaptiles.org/' },
  {
    text: '© OpenStreetMap contributors',
    url: 'https://www.openstreetmap.org/copyright',
  },
];
const terrainCredits: MapCredit[] = [
  {
    text: 'Terrain Tiles by Mapzen on AWS Open Data',
    url: 'https://registry.opendata.aws/terrain-tiles/',
  },
  {
    text: 'Elevation sources: SRTM, GMTED2010, ETOPO1 and others',
    url: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
  },
];

export function mapCredits(layer: BaseLayer): MapCredit[] {
  if (layer === 'standard') return [...vectorCredits];
  if (layer === 'topographic') return [...vectorCredits, ...terrainCredits];
  const imagery: MapCredit[] = [
    {
      text: 'EOxCloudless by EOX IT Services GmbH',
      url: 'https://cloudless.eox.at/',
    },
    {
      // The attribution EOX requires for this edition.
      text: 'Contains modified Copernicus Sentinel data 2025',
      url: 'https://cloudless.eox.at/',
    },
    {
      text: 'CC BY-NC-SA 4.0',
      url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    },
  ];
  // Satellite always draws the vector map's labels over the imagery.
  return [...vectorCredits, ...imagery];
}

/** Labels use the local name (what street signs show) instead of English. */
export function localNames(style: StyleSpecification): StyleSpecification {
  for (const layer of style.layers) {
    if (layer.type !== 'symbol' || !layer.layout?.['text-field']) continue;
    if (JSON.stringify(layer.layout['text-field']).includes('"name'))
      layer.layout['text-field'] = [
        'coalesce',
        ['get', 'name'],
        ['get', 'name:latin'],
      ];
  }
  return style;
}

/** Source layers drawn above the terrain shading and contours. */
const ABOVE_TERRAIN = new Set([
  'aeroway',
  'boundary',
  'building',
  'transportation',
  'transportation_name',
]);

/** Where terrain goes: under roads, buildings and every label. */
export function terrainIndex(layers: LayerSpecification[]): number {
  const index = layers.findIndex(
    (layer) =>
      layer.type === 'symbol' ||
      ABOVE_TERRAIN.has(
        (layer as { 'source-layer'?: string })['source-layer'] ?? '',
      ),
  );
  return index < 0 ? layers.length : index;
}

/**
 * The terrain tiles through the site's proxy (src/terrain-proxy.ts), as an
 * absolute address: maplibre-contour fetches them in a blob: worker, where a
 * path has no base to resolve against.
 */
export const terrainProxyUrl = (origin: string) =>
  `${origin}${TERRAIN_PATH}/{z}/{x}/{y}.png`;

/** The HTTP status of a terrain tile that failed, as maplibre-contour
 * passes the error from its worker, as text: `Bad response: <status> for
 * <url>`; undefined when there was no answer. */
const terrainStatus = (error: unknown) => {
  const status = /Bad response: (\d{3})\b/.exec(String(error))?.[1];
  return status ? Number(status) : undefined;
};

/**
 * Whether a terrain tile that failed through the proxy is asked of S3: when
 * the proxy itself failed (no answer, its 503, its daily ceiling among them,
 * a 500 or Cloudflare's own error page such as 1027, the plan's daily
 * requests spent), not for a tile that does not exist (404), a refused
 * address (400), S3's own failure (the proxy's 502), a cancellation or the
 * 10 s deadline.
 */
export function terrainProxyFailed(error: unknown, aborted: boolean): boolean {
  if (aborted || /\b(timed out|aborted)\b/.test(String(error))) return false;
  const status = terrainStatus(error);
  return status === undefined || ![400, 404, 502].includes(status);
}

/** maplibre-contour's timer of a tile, passed after its abort controller:
 * its worker adds a `fetch` mark for each tile it actually requested. */
type TileTimer = { marks?: { fetch?: unknown[] } } | undefined;
const fetchMarks = (timer: unknown) =>
  (timer as TileTimer)?.marks?.fetch?.length ?? 0;

/** What `withTerrainFallback` changes of maplibre-contour's tile source. */
interface DemTiles {
  fetchTile(
    z: number,
    x: number,
    y: number,
    abort: AbortController,
    ...rest: never[]
  ): Promise<unknown>;
  fetchContourTile(
    z: number,
    x: number,
    y: number,
    options: never,
    abort: AbortController,
    ...rest: never[]
  ): Promise<unknown>;
}

/**
 * Makes `proxy`, the terrain tiles through the site's proxy, take them from
 * `direct` (the same tiles on S3) for the rest of the visit once the proxy
 * itself fails (`terrainProxyFailed`, its daily ceiling included): the tile
 * that failed is asked of S3 once, a fallback and not a retry, and no later
 * tile spends a request on the proxy. The visit's first tile goes alone,
 * the others after its answer. Every request either source sends,
 * in maplibre-contour's worker too, is counted for Services in Settings
 * (#51) under Terrain Tiles, as the other proxies' are under their service,
 * with its last result.
 */
export function withTerrainFallback(proxy: DemTiles, direct: DemTiles) {
  const viaProxy = {
    fetchTile: proxy.fetchTile.bind(proxy),
    fetchContourTile: proxy.fetchContourTile.bind(proxy),
  };
  let onS3 = false;
  /** `ask`, with the requests its worker sent counted and its result. */
  const counted = async <T>(timer: unknown, ask: () => Promise<T>) => {
    const before = fetchMarks(timer);
    const report = () => {
      for (let i = fetchMarks(timer); i > before; i--) countRequest('terrain');
    };
    try {
      const result = await ask();
      if (fetchMarks(timer) > before) reportResult('terrain', 'ok');
      report();
      return result;
    } catch (error) {
      if (fetchMarks(timer) > before)
        reportMapFailure('terrain', terrainStatus(error));
      report();
      throw error;
    }
  };
  /** A tile from the proxy, else from S3 from now on. */
  const attempt = <T>(
    abort: AbortController,
    timer: unknown,
    fromProxy: () => Promise<T>,
    fromS3: () => Promise<T>,
  ): Promise<T> =>
    onS3
      ? counted(timer, fromS3)
      : counted(timer, fromProxy).catch((error: unknown) => {
          if (!terrainProxyFailed(error, abort.signal.aborted)) throw error;
          onS3 = true;
          return counted(timer, fromS3);
        });
  /** The visit's first tile, alone: the others wait for its answer, so a
   * proxy that fails (its daily ceiling, 1027) costs the visit one request,
   * not a screen of them. */
  let first: Promise<unknown> | undefined;
  const tile = async <T>(
    abort: AbortController,
    timer: unknown,
    fromProxy: () => Promise<T>,
    fromS3: () => Promise<T>,
  ): Promise<T> => {
    if (first) await first;
    else {
      const answer = attempt(abort, timer, fromProxy, fromS3);
      first = answer.catch(() => undefined);
      return answer;
    }
    return attempt(abort, timer, fromProxy, fromS3);
  };
  proxy.fetchTile = (z, x, y, abort, ...rest) =>
    tile(
      abort,
      rest[0],
      () => viaProxy.fetchTile(z, x, y, abort, ...rest),
      () => direct.fetchTile(z, x, y, abort, ...rest),
    );
  proxy.fetchContourTile = (z, x, y, options, abort, ...rest) =>
    tile(
      abort,
      rest[0],
      () => viaProxy.fetchContourTile(z, x, y, options, abort, ...rest),
      () => direct.fetchContourTile(z, x, y, options, abort, ...rest),
    );
}

export interface TerrainSources {
  /** Raster DEM tile URL (shared with the contour generator's cache). */
  dem: string;
  /** Contour vector tile URL generated on the device from the DEM. */
  contours: string;
}

const clone = <T>(value: T): T => structuredClone(value);

/** Water and path names, which OpenFreeMap's style draws too faint to read. */
const WATER_LABEL = '#263f75';
const PATH_LABEL = '#6b5540';
/** Names over imagery: light with a dark edge, readable on any ground. */
const IMAGERY_LABEL = '#ffffff';
const IMAGERY_LABEL_HALO = '#10181f';

/**
 * Draws names in colors that can be read over the layer. Road shields keep
 * their own, since their text is drawn on the shield.
 */
export function readableLabels(style: StyleSpecification, layer: BaseLayer) {
  for (const item of style.layers) {
    if (
      item.type !== 'symbol' ||
      !item.layout?.['text-field'] ||
      item.id.includes('shield')
    )
      continue;
    if (layer === 'satellite')
      item.paint = {
        ...item.paint,
        'text-color': IMAGERY_LABEL,
        'text-halo-color': IMAGERY_LABEL_HALO,
        'text-halo-width': 1.5,
        'text-halo-blur': 0,
      };
    else if (item.id.startsWith('water'))
      item.paint = { ...item.paint, 'text-color': WATER_LABEL };
    else if (item.id === 'highway-name-path')
      item.paint = {
        ...item.paint,
        'text-color': PATH_LABEL,
        'text-halo-width': 1,
      };
  }
}

/**
 * The planner's style for a layer, from OpenFreeMap's style. Satellite keeps
 * only the base map's labels; topographic adds shading and contours
 * under the roads. The base style is never modified.
 */
export function basemapStyle(
  base: StyleSpecification,
  layer: BaseLayer,
  terrainSources?: TerrainSources,
): StyleSpecification {
  const style = localNames(clone(base));
  readableLabels(style, layer);
  // The style's raster layers (the relief) draw without their 300 ms fade,
  // which draws frames for each tile of a load; labels already have none.
  for (const item of style.layers)
    if (item.type === 'raster')
      item.paint = { ...item.paint, 'raster-fade-duration': 0 };
  if (layer === 'standard') return style;
  if (layer === 'topographic') {
    if (!terrainSources) return style;
    const sources: Record<string, SourceSpecification> = {
      ...style.sources,
      terrain: {
        type: 'raster-dem',
        tiles: [terrainSources.dem],
        tileSize: 256,
        maxzoom: TERRAIN_MAXZOOM,
        encoding: 'terrarium',
      },
      contours: {
        type: 'vector',
        tiles: [terrainSources.contours],
        maxzoom: TERRAIN_MAXZOOM,
      },
    };
    const terrain: LayerSpecification[] = [
      {
        id: 'terrain-hillshade',
        type: 'hillshade',
        source: 'terrain',
        paint: {
          'hillshade-exaggeration': 0.35,
          'hillshade-shadow-color': '#473b24',
          'hillshade-highlight-color': '#ffffff',
        },
      },
      {
        id: 'terrain-contours',
        type: 'line',
        source: 'contours',
        'source-layer': 'contours',
        minzoom: 11,
        paint: {
          'line-color': '#9a6b3d',
          'line-opacity': ['match', ['get', 'level'], 1, 0.55, 0.3],
          'line-width': ['match', ['get', 'level'], 1, 1, 0.5],
        },
      },
    ];
    const at = terrainIndex(style.layers);
    return {
      ...style,
      sources,
      layers: [
        ...style.layers.slice(0, at),
        ...terrain,
        ...style.layers.slice(at),
      ],
    };
  }
  const kept = style.layers.filter((item) => item.type === 'symbol');
  const used = new Set(
    kept.map((item) => (item as { source?: string }).source ?? ''),
  );
  const sources: Record<string, SourceSpecification> = Object.fromEntries(
    Object.entries(style.sources).filter(([id]) => used.has(id)),
  );
  sources.satellite = {
    type: 'raster',
    tiles: [SATELLITE_URL],
    tileSize: 256,
    maxzoom: SATELLITE_MAXZOOM,
  };
  return {
    ...style,
    sources,
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': '#1f2a24' },
      },
      { id: 'satellite', type: 'raster', source: 'satellite' },
      ...kept,
    ],
  };
}

const styles = new Map<string, Promise<StyleSpecification | null>>();
/** The OpenFreeMap style, fetched once per page without credentials. */
export function fetchStyle(
  url = STYLE_URL,
): Promise<StyleSpecification | null> {
  let style = styles.get(url);
  if (!style) {
    const service = mapService(url);
    if (service) countRequest(service);
    style = fetch(url, { credentials: 'omit' })
      .then((response) => {
        if (service) reportResponse(service, response);
        return response.ok
          ? (response.json() as Promise<StyleSpecification>)
          : null;
      })
      .catch(() => {
        if (service) reportFailure(service);
        return null;
      });
    // A failed load is asked again next time, not remembered.
    void style.then((value) => {
      if (!value) styles.delete(url);
    });
    styles.set(url, style);
  }
  return style.then((value) => (value ? clone(value) : null));
}

/** A tile's place in the tile pyramid, as MapLibre reloads it. */
interface TileId {
  x: number;
  y: number;
  z: number;
}
/**
 * Asks again, when the connection returns, for the tiles of `map` that
 * failed meanwhile (a map moved while offline stays blank otherwise): one
 * request per failed tile on each `online` event, only for tiles still in
 * view, never in a loop (docs/agents/NETWORK.md); loaded tiles are not asked
 * again.
 * Returns the cleanup for a map that is removed.
 */
export function refetchTilesOnline(map: GLMap): () => void {
  const failed = new Map<string, Map<string, TileId>>();
  // A tile's error carries its source and tile (not in MapLibre's types).
  const onError = (event: object) => {
    const { sourceId: source, tile: errored } = event as {
      sourceId?: string;
      tile?: { tileID?: { canonical?: TileId } };
    };
    const tile = errored?.tileID?.canonical;
    if (!source || !tile) return;
    const tiles = failed.get(source) ?? new Map<string, TileId>();
    tiles.set(`${tile.z}/${tile.x}/${tile.y}`, {
      x: tile.x,
      y: tile.y,
      z: tile.z,
    });
    failed.set(source, tiles);
  };
  const onOnline = () => {
    for (const [source, tiles] of failed)
      // A source the current style no longer has (another map layer).
      if (map.getSource(source)) map.refreshTiles(source, [...tiles.values()]);
    failed.clear();
  };
  map.on('error', onError);
  window.addEventListener('online', onOnline);
  return () => {
    map.off('error', onError);
    window.removeEventListener('online', onOnline);
  };
}

/** A map request that failed, with its HTTP status when it had an answer. */
function reportMapFailure(service: ServiceId, status: number | undefined) {
  if (!navigator.onLine || !status) reportFailure(service);
  else reportResult(service, status === 429 ? 'limit' : 'error', { status });
}

/** The map services and their addresses, for the service diagnostics (#51). */
const MAP_SERVICES: readonly [ServiceId, string][] = [
  ['openfreemap', STYLE_URL],
  ['terrain', TERRAIN_URL],
  ['eox', eox],
];
/** The address of a map service, or undefined for another service. */
export function mapServiceUrl(id: ServiceId): string | undefined {
  return MAP_SERVICES.find(([service]) => service === id)?.[1];
}
function mapService(url: string | undefined): ServiceId | undefined {
  try {
    const host = url && new URL(url).hostname;
    return MAP_SERVICES.find(
      ([, address]) => new URL(address).hostname === host,
    )?.[0];
  } catch {
    return undefined;
  }
}
/**
 * MapLibre's `transformRequest` for every map: counts each request to a map
 * service (#51) and changes nothing.
 */
export function countMapRequest(url: string): { url: string } {
  const service = mapService(url);
  if (service) countRequest(service);
  return { url };
}
/**
 * Reports the results of a map's tiles to the service diagnostics (#51): a
 * loaded tile is an answer, a failed one an error with its HTTP status (or
 * offline). Returns the cleanup for a map that is removed.
 */
export function reportMapResults(map: GLMap): () => void {
  // A tile's error carries its request (not in MapLibre's types).
  const onError = (event: object) => {
    const { error } = event as { error?: { status?: number; url?: string } };
    const service = mapService(error?.url);
    if (service) reportMapFailure(service, error?.status);
  };
  const onData = (event: object) => {
    const { dataType, sourceId, tile } = event as {
      dataType?: string;
      sourceId?: string;
      tile?: unknown;
    };
    if (dataType !== 'source' || !tile || !sourceId) return;
    const source = map.getSource(sourceId) as
      { tiles?: string[]; url?: string } | undefined;
    const service = mapService(source?.tiles?.[0] ?? source?.url);
    if (service) reportResult(service, 'ok');
  };
  map.on('error', onError);
  map.on('data', onData);
  return () => {
    map.off('error', onError);
    map.off('data', onData);
  };
}

/** WebGL renderers that draw on the CPU, without a GPU. */
const SOFTWARE_RENDERER = /SwiftShader|llvmpipe|softpipe|Software Rasterizer/i;
/**
 * The resolution a map draws at: the screen's, except where WebGL is drawn
 * on the CPU (no GPU, or one the browser blocks), whose every frame costs in
 * proportion to its pixels and blocks the page: one canvas pixel per CSS
 * pixel there, so the map stays responsive (#151). `undefined` is MapLibre's
 * default, the screen's resolution; devices with a GPU never change.
 */
export function mapPixelRatio(): number | undefined {
  softwareWebGL ??= rendersOnCpu();
  return softwareWebGL ? Math.min(1, devicePixelRatio) : undefined;
}
/** The renderer never changes during a page's life: asked once. */
let softwareWebGL: boolean | undefined;
function rendersOnCpu(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = info
      ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL))
      : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return SOFTWARE_RENDERER.test(renderer);
  } catch {
    return false;
  }
}

/** Whether the browser can draw a WebGL map at all. */
export function webglSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
