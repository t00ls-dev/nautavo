import type {
  ExpressionSpecification,
  LineLayerSpecification,
  Map as VectorMap,
} from 'maplibre-gl';
import type { Coord } from './core';

/**
 * What the navigation map draws over the base map: the route, the part
 * already travelled, the part still ahead (above it, and narrower, so on a
 * road used more than once both show), the accuracy ring of a weak fix and,
 * off the route, the dashed straight line back to it. All GeoJSON built from
 * page memory.
 *
 * The travelled and ahead lines hold the whole route once, cut into
 * stretches of `CHUNK_LENGTH` (`routeChunks`): the stretches behind and
 * ahead show by filter (`splitAtChunk`), and only the stretch under way is
 * sent again as the traveler moves (`travelled-now`, `ahead-now`), since
 * sending a long track to MapLibre on every frame slowed the replay (#363).
 */

const lonLat = ([lat, lon]: Coord) => [lon, lat];

/** Track segments as one feature; empty for none. */
export const lines = (segments: Coord[][]) => ({
  type: 'Feature' as const,
  properties: {},
  geometry: {
    type: 'MultiLineString' as const,
    coordinates: segments.map((part) => part.map(lonLat)),
  },
});

/** The stretches of a route (`routeChunks`) as features, each with its index. */
export const chunkLines = (chunks: { chunk: number; coords: Coord[] }[]) => ({
  type: 'FeatureCollection' as const,
  features: chunks.map(({ chunk, coords }) => ({
    type: 'Feature' as const,
    properties: { chunk },
    geometry: {
      type: 'LineString' as const,
      coordinates: coords.map(lonLat),
    },
  })),
});

/** The zoom levels between which the lines grow to their full width. */
const MIDDLE = 13;
const NEAR = 15;
const byZoom = (
  far: number,
  middle: number,
  near: number,
): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  11,
  far,
  MIDDLE,
  middle,
  NEAR,
  near,
];
/**
 * Every line draws on the route's own points, as the planner's does (#546):
 * the whole route and the way travelled at full width, the way ahead a
 * narrower core above them. Ahead of the traveler the core lies on the whole
 * route, in the same green; over a stretch already travelled the gray shows
 * on both sides of it, with no need to know which roads the route repeats.
 */
const ROUTE_COLOR = '#12796e';
const ROUTE_WIDTH = byZoom(4, 5, 8);
const AHEAD_WIDTH = byZoom(2, 3, 5);
const LINE = { 'line-cap': 'round', 'line-join': 'round' } as const;
const TRAVELLED_PAINT: NonNullable<LineLayerSpecification['paint']> = {
  'line-color': [
    'interpolate',
    ['linear'],
    ['zoom'],
    MIDDLE,
    '#a9b4bd',
    NEAR,
    '#8795a1',
  ],
  'line-width': ROUTE_WIDTH,
};
const AHEAD_PAINT: NonNullable<LineLayerSpecification['paint']> = {
  'line-color': ROUTE_COLOR,
  'line-width': AHEAD_WIDTH,
};

/**
 * Meters of route per stretch: the most sent again as the traveler moves,
 * and how often the filters change (every 0.4 s at the fastest replay).
 */
export const CHUNK_LENGTH = 1000;

/**
 * Shows the stretches before `chunk` as travelled and those after it as
 * ahead; the stretch `chunk` itself draws from the `-now` sources.
 */
export function splitAtChunk(m: VectorMap, chunk: number) {
  m.setFilter('nav-travelled', ['<', ['get', 'chunk'], chunk]);
  m.setFilter('nav-ahead', ['>', ['get', 'chunk'], chunk]);
}

/** A circle of `radius` meters around `center`, for the accuracy ring. */
export function circleAround(center: Coord, radius: number) {
  const [lat, lon] = center,
    dLat = radius / 111320,
    dLon = radius / (111320 * Math.cos((lat * Math.PI) / 180) || 1);
  const ring = Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * 2 * Math.PI;
    return [lon + dLon * Math.cos(a), lat + dLat * Math.sin(a)];
  });
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'Polygon' as const, coordinates: [ring] },
  };
}

/** The dashed way back from the position to the rejoin point. */
export function rejoinLine(from: Coord, to: Coord) {
  return {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        properties: {},
        geometry: {
          type: 'LineString' as const,
          coordinates: [lonLat(from), lonLat(to)],
        },
      },
      {
        type: 'Feature' as const,
        properties: {},
        geometry: { type: 'Point' as const, coordinates: lonLat(to) },
      },
    ],
  };
}

/**
 * The sources (`route`, `travelled`, `travelled-now`, `ahead`, `ahead-now`,
 * `accuracy`, `rejoin`) and their layers.
 */
export function addNavigationLayers(m: VectorMap) {
  for (const id of [
    'travelled',
    'travelled-now',
    'route',
    'ahead',
    'ahead-now',
    'accuracy',
    'rejoin',
  ])
    m.addSource(id, { type: 'geojson', data: lines([]) });
  m.addLayer({
    id: 'nav-accuracy',
    type: 'fill',
    source: 'accuracy',
    paint: {
      'fill-color': '#0b72c6',
      'fill-opacity': 0.18,
      'fill-outline-color': '#0b72c6',
    },
  });
  m.addLayer({
    id: 'nav-route',
    type: 'line',
    source: 'route',
    layout: LINE,
    paint: { 'line-color': ROUTE_COLOR, 'line-width': ROUTE_WIDTH },
  });
  // The way travelled, then the way ahead above it, each its stretches
  // behind or ahead and then the stretch under way.
  for (const [id, source, paint] of [
    ['nav-travelled', 'travelled', TRAVELLED_PAINT],
    ['nav-travelled-now', 'travelled-now', TRAVELLED_PAINT],
    ['nav-ahead', 'ahead', AHEAD_PAINT],
    ['nav-ahead-now', 'ahead-now', AHEAD_PAINT],
  ] as const)
    m.addLayer({ id, type: 'line', source, layout: LINE, paint });
  // Off the route: a dashed straight line to the rejoin point, and a ring
  // there. Dashes say it is not a road.
  m.addLayer({
    id: 'nav-rejoin',
    type: 'line',
    source: 'rejoin',
    filter: ['==', ['geometry-type'], 'LineString'],
    layout: { 'line-cap': 'round' },
    paint: {
      'line-color': '#74420b',
      'line-width': 4,
      'line-dasharray': [0.5, 2],
    },
  });
  m.addLayer({
    id: 'nav-rejoin-point',
    type: 'circle',
    source: 'rejoin',
    filter: ['==', ['geometry-type'], 'Point'],
    paint: {
      'circle-radius': 9,
      'circle-color': '#ffffff',
      'circle-stroke-color': '#74420b',
      'circle-stroke-width': 4,
    },
  });
}
