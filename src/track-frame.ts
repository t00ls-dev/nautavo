import { extent } from './arrays';
import type { Coord } from './core';

/**
 * How a track sits in a picture of it: the map view that frames it and where
 * each coordinate falls, north up and in Web Mercator as on the map. Shared by
 * the share image, the printed route and the drawings of Saved routes.
 */

/** Map tiles are 512 CSS pixels wide in MapLibre. */
const TILE = 512;
/** The highest zoom an image frames a short track at. */
const MAX_ZOOM = 16;
const mercatorX = (lon: number) => (lon + 180) / 360;
const mercatorY = (lat: number) => {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
};

/**
 * The view that fits the coordinates into a `width` × `height` CSS-pixel box
 * with `pad` pixels left free on each side (`pad.top` more where a card sits
 * over the map): Web Mercator center and zoom, as MapLibre computes them.
 */
export function frameView(
  coords: Coord[],
  width: number,
  height: number,
  pad: { top: number; side: number; bottom: number },
): { lon: number; lat: number; zoom: number; x: number; y: number } {
  const [minX, maxX] = extent(coords.map((c) => mercatorX(c[1]))),
    [minY, maxY] = extent(coords.map((c) => mercatorY(c[0])));
  const room = {
    w: Math.max(1, width - 2 * pad.side),
    h: Math.max(1, height - pad.top - pad.bottom),
  };
  const zoom = Math.min(
    MAX_ZOOM,
    Math.log2(
      Math.min(
        room.w / TILE / Math.max(maxX - minX, 1e-9),
        room.h / TILE / Math.max(maxY - minY, 1e-9),
      ),
    ),
  );
  const scale = TILE * 2 ** zoom;
  // The track's middle sits in the middle of the free box, which the larger
  // top padding moves down.
  const x = (minX + maxX) / 2,
    y = (minY + maxY) / 2 - (pad.top - pad.bottom) / 2 / scale;
  const lon = x * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
  return { lon, lat, zoom, x, y };
}

/**
 * The view framing `coords` in a `width` × `height` pixel image drawn at
 * `scale` (see `mapShot`), and the image pixel of a coordinate in it. Also
 * used alone where the track is drawn without a base map.
 */
export function trackProjection(
  coords: Coord[],
  width: number,
  height: number,
  scale: number,
  pad: { top: number; side: number; bottom: number },
) {
  const view = frameView(coords, width / scale, height / scale, pad);
  const worldPx = TILE * 2 ** view.zoom * scale;
  const project = (c: Coord): [number, number] => [
    (mercatorX(c[1]) - view.x) * worldPx + width / 2,
    (mercatorY(c[0]) - view.y) * worldPx + height / 2,
  ];
  return { view, project };
}
