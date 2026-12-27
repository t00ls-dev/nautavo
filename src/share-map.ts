import { basemapStyle, countMapRequest, reportMapResults } from './basemap';
import { STYLE_URL } from './map-services';
import { fetchStyle } from './map-style';
import type { Coord } from './core';
import { loadMapLibre } from './maplibre-loader';
import { trackProjection } from './track-frame';

/**
 * The map of a share image (#45) and of the printed route (#25): the
 * Standard base map framed on a track, drawn once by a hidden MapLibre map
 * of the image's size and copied to a canvas, with the projection that places
 * the track on it (src/track-frame.ts). Only the tiles of that view are asked
 * for, on the explicit choice to make the image or print; nothing is kept.
 * Without the style (offline) there is no picture and the caller draws the
 * track over a plain background with the same projection.
 */

export interface MapShot {
  /** The base map, `width` × `height` pixels, or null when it did not load. */
  image: HTMLCanvasElement | null;
  /** The map was drawn with all it asked for. */
  whole: boolean;
  /** Image pixel of a coordinate. */
  project: (coord: Coord) => [number, number];
}

/** How long the base map may take to draw before the image goes without it, ms. */
const LOAD_TIMEOUT = 15_000;

/**
 * Draws the base map for `coords` into a `width` × `height` pixel image whose
 * map text reads at `scale` times the screen's size (the image is seen
 * smaller than it is drawn), framed with `pad` CSS pixels.
 */
export async function mapShot(
  coords: Coord[],
  width: number,
  height: number,
  scale: number,
  pad: { top: number; side: number; bottom: number },
): Promise<MapShot> {
  const cssW = width / scale,
    cssH = height / scale;
  const { view, project } = trackProjection(coords, width, height, scale, pad);
  const [ml, base] = await Promise.all([
    loadMapLibre().catch(() => null),
    fetchStyle(STYLE_URL),
  ]);
  const none: MapShot = { image: null, whole: false, project };
  if (!ml || !base) return none;
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = `position:fixed;left:-${cssW + 100}px;top:0;width:${cssW}px;height:${cssH}px;pointer-events:none`;
  document.body.append(box);
  let map: import('maplibre-gl').Map | null = null;
  try {
    map = new ml.Map({
      container: box,
      style: basemapStyle(base, 'standard'),
      center: [view.lon, view.lat],
      zoom: view.zoom,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
      pixelRatio: scale,
      canvasContextAttributes: { preserveDrawingBuffer: true },
      // MapLibre's default 'same-origin' credentials send nothing cross-origin.
      transformRequest: countMapRequest,
    });
    const drawn = map;
    // As its tiles do without a connection: the map comes without them.
    let failed = false;
    reportMapResults(drawn);
    const loaded = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), LOAD_TIMEOUT);
      drawn.once('idle', () => {
        clearTimeout(timer);
        resolve(true);
      });
      drawn.on('error', () => (failed = true));
    });
    if (!loaded && !drawn.isStyleLoaded()) return none;
    const image = document.createElement('canvas');
    image.width = width;
    image.height = height;
    image.getContext('2d')!.drawImage(drawn.getCanvas(), 0, 0, width, height);
    return { image, whole: loaded && !failed, project };
  } catch {
    return none;
  } finally {
    map?.remove();
    box.remove();
  }
}
