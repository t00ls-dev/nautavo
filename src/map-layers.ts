import type { StyleSpecification } from 'maplibre-gl';
import type { PlannerMap } from './planner-map';
import { setupMapCredits } from './map-credits';
import {
  NEUTRAL_STYLE,
  basemapStyle,
  mapPixelRatio,
  terrainProxyUrl,
  withTerrainFallback,
  type BaseLayer,
  type TerrainSources,
} from './basemap';
import { STYLE_URL } from './map-services';
import { fetchStyle } from './map-style';
import { TERRAIN_MAXZOOM, TERRAIN_URL } from './terrain-format';
import { loadMapLibre } from './maplibre-loader';
import { webglSupported } from './webgl';
import { byId as $ } from './dom';
import { uprightPhone } from './panel';
import { PREFERENCE, readPreference, writePreference } from './preferences';

/**
 * A recorded or planned line on the planner map: its color on each base map,
 * drawn over a white casing (the route, an activity's track).
 */
const ROUTE_COLORS: Record<string, string> = {
  standard: '#12796e',
  topographic: '#174cbd',
  satellite: '#b61f64',
};
export const routeLineColor = (): string =>
  ROUTE_COLORS[document.body.dataset.mapLayer ?? 'standard'] ??
  ROUTE_COLORS.standard;

/** Contour intervals in meters per zoom: [minor, major]. */
const CONTOUR_THRESHOLDS: Record<number, [number, number]> = {
  11: [100, 500],
  12: [50, 250],
  13: [20, 100],
  14: [10, 50],
  15: [10, 50],
};

/** Longest wait before the first load of the base map is shown anyway. */
const FIRST_LOAD_WAIT = 4000;
/** Resolution of the first load, sharpened once its tiles are drawn. */
const FIRST_LOAD_PIXEL_RATIO = 0.5;

/**
 * The planner's base map: the MapLibre map draws OpenFreeMap's vector style,
 * the same map as navigation, composed for the selected layer. Without the
 * style, the route and markers still draw over a neutral background with a
 * notice; without WebGL there is no map, and a notice says the panel works.
 */
/** `asked` is the style, where the page asked for it before this map's own
 * code was there. */
export function setupMapLayers(
  map: PlannerMap,
  asked?: ReturnType<typeof fetchStyle>,
) {
  const updateCredits = setupMapCredits(map);
  let active: BaseLayer = 'standard';
  const saved = readPreference(PREFERENCE.mapLayer);
  if (saved === 'standard' || saved === 'topographic' || saved === 'satellite')
    active = saved;
  let base: StyleSpecification | null = null,
    terrain: TerrainSources | null = null,
    terrainLoading: Promise<TerrainSources | null> | null = null,
    revision = 0;
  /** False without WebGL, or once MapLibre itself could not be loaded. */
  let drawable = webglSupported();
  /** Contours are generated on the device from the same terrain tiles,
   * asked of the site's proxy, and of S3 for a tile the proxy failed. Both
   * sources share maplibre-contour's one worker. */
  const loadTerrain = () =>
    (terrainLoading ??= Promise.all([
      loadMapLibre(),
      import('maplibre-contour'),
    ])
      .then(([ml, { default: contour }]) => {
        const source = (url: string, id: string) =>
          new contour.DemSource({
            url,
            id,
            encoding: 'terrarium',
            maxzoom: TERRAIN_MAXZOOM,
            worker: true,
          });
        const dem = source(terrainProxyUrl(location.origin), 'dem');
        withTerrainFallback(dem.manager, source(TERRAIN_URL, 'dem-s3').manager);
        dem.setupMaplibre(ml);
        return (terrain = {
          dem: dem.sharedDemProtocolUrl,
          contours: dem.contourProtocolUrl({
            thresholds: CONTOUR_THRESHOLDS,
            elevationKey: 'ele',
            levelKey: 'level',
            contourLayer: 'contours',
          }),
        });
      })
      .catch(() => {
        terrainLoading = null;
        return null;
      }));
  const currentStyle = () =>
    base ? basemapStyle(base, active, terrain ?? undefined) : NEUTRAL_STYLE;
  const apply = async () => {
    const current = ++revision;
    if (active === 'topographic') await loadTerrain();
    if (!map.gl() || current !== revision) return;
    map.setStyle(currentStyle());
  };
  const loadBase = async () => {
    base ??= await (asked ?? fetchStyle(STYLE_URL));
    asked = undefined;
    $('map-no-style').hidden = Boolean(base);
  };
  // A style that failed (offline, for instance) is asked once more when the
  // connection returns, as routing does; never in a loop.
  window.addEventListener('online', () => {
    // MapLibre may still be on its way: the map then opens with the style.
    if (base || !drawable) return;
    void loadBase().then(() => (base ? apply() : undefined));
  });
  /**
   * The first load draws at a lower resolution until its tiles are drawn (or
   * 4 s pass), then at the screen's (one pixel per CSS pixel without a GPU,
   * `mapPixelRatio`). Where the browser renders WebGL without the GPU, each
   * frame's cost grows with its pixels, and the first load draws one frame
   * per arriving tile.
   */
  const sharpenWhenLoaded = (gl: NonNullable<ReturnType<PlannerMap['gl']>>) => {
    const sharpen = () => {
      clearTimeout(timer);
      // null (documented, missing from the type) follows devicePixelRatio
      // again, as when the browser zooms or the window changes screens;
      // without a GPU the map keeps one pixel per CSS pixel (mapPixelRatio).
      gl.setPixelRatio(mapPixelRatio() ?? (null as unknown as number));
    };
    const timer = setTimeout(sharpen, FIRST_LOAD_WAIT);
    gl.once('idle', sharpen);
  };
  const start = async () => {
    if (!drawable) {
      $('map-no-gl').hidden = false;
      // Tools for a map that cannot be drawn go too (#216); Undo stays.
      $('map').closest('.map-container')!.classList.add('no-map');
      return;
    }
    try {
      const [ml] = await Promise.all([loadMapLibre(), loadBase()]);
      if (active === 'topographic') await loadTerrain();
      // Created with the final style, so the first load draws one style only.
      const gl = map.create(ml, currentStyle(), {
        pixelRatio: FIRST_LOAD_PIXEL_RATIO,
      });
      sharpenWhenLoaded(gl);
      // A layer chosen while terrain was still loading.
      if (active === 'topographic' && !terrain) void apply();
    } catch {
      drawable = false;
      $('map-no-style').hidden = false;
    }
  };
  const updateOverlay = () => updateCredits(active);
  const render = () => {
    document.body.dataset.mapLayer = active;
    document
      .querySelectorAll<HTMLButtonElement>('[data-layer]')
      .forEach((button) =>
        button.setAttribute(
          'aria-checked',
          String(button.dataset.layer === active),
        ),
      );
    updateOverlay();
    void apply();
  };
  const button = $('layers-toggle'),
    menu = $('layers-menu');
  const close = (focus = false) => {
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (focus) button.focus();
  };
  // On a phone held upright Layers and analyses is a sheet over the route panel
  // (#308), so it leaves the map's stacking context while it shows.
  const home = menu.parentElement!;
  const place = () => {
    const over = uprightPhone() && !button.matches(':disabled');
    const parent = over ? document.body : home;
    if (menu.parentElement !== parent) parent.append(menu);
  };
  // Open as another area shows, it goes back among the map's disabled
  // controls, and comes over the panel again in Plan.
  new MutationObserver(() => {
    if (!menu.hidden) place();
  }).observe(document.body, {
    attributes: true,
    attributeFilter: ['data-area'],
  });
  button.onclick = () => {
    const opening = menu.hidden;
    if (opening) place();
    menu.hidden = !opening;
    button.setAttribute('aria-expanded', String(opening));
    if (opening) {
      $('point-menu').hidden = true;
      (menu.querySelector('[aria-checked=true]') as HTMLElement).focus();
    }
  };
  menu.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach((option) => {
    option.onclick = () => {
      active = option.dataset.layer as BaseLayer;
      writePreference(PREFERENCE.mapLayer, active);
      render();
      close(true);
    };
  });
  menu.addEventListener('keydown', (event) => {
    const options = [
      ...menu.querySelectorAll<HTMLElement>('button,input'),
    ].filter((item) => !item.closest('[hidden]'));
    const index = options.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      options[
        (index + (event.key === 'ArrowDown' ? 1 : options.length - 1)) %
          options.length
      ].focus();
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      options[event.key === 'Home' ? 0 : options.length - 1].focus();
    }
    if (event.key === 'Tab') close();
  });
  document.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      !menu.hidden &&
      !button.matches(':disabled')
    ) {
      event.preventDefault();
      close(true);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (
      !menu.contains(event.target as Node) &&
      !button.contains(event.target as Node)
    )
      close();
  });
  render();
  // The map starts after the page has loaded and painted a frame, so the
  // panel's text shows before MapLibre's first, heavier tasks.
  const afterPaint = () =>
    requestAnimationFrame(() => setTimeout(() => void start()));
  if (document.readyState === 'complete') afterPaint();
  else window.addEventListener('load', afterPaint, { once: true });
}
