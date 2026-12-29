import type { Activity } from '../activity';
import { setupActivityCharts } from '../activity-charts';
import { ACTIVITY_GROUP, setupActivityMap } from '../activity-map';
import type { Coord, Route } from '../core';
import { t } from '../i18n';
import { routeLineColor, setupMapLayers } from '../map-layers';
import { compactLayout } from '../panel';
import { highlightLayers, PlannerMap, type MapMarker } from '../planner-map';
import { createArranger, type Arranger } from '../map-arranger';
import { clickByKeys, lineFeature, RANK } from '../map-features';
import { PIN_RADIUS, PIN_TOP } from '../map-layout';
import { localView } from '../default-view';
import {
  setupPointGroups,
  type PointPin,
  type Together,
} from '../point-groups';
import { setupPointMenu } from '../point-menu';
import { placementMode } from '../placement-mode';
import { createCrosshair, createLoupe } from '../point-placement';
import { createPointPopup, createTrash, pointRole } from '../point-removal';
import { setupRouteAnalyses } from '../route-analyses';
import { setupRouteDrag } from '../route-drag';
import { createRouteFit } from '../route-fit';
import { startView } from '../start-view';
import type { WeatherMark } from '../weather-cards';
import { setupWeatherMarkers } from '../weather-markers';
import { locale } from '../app/locale';
import type { AnalysesStore } from './analyses-store';
import type { MapEvents, MapPoints, MapPort, MapRoute } from './port';

/** The route's line over its white casing. */
const routeLayers: Parameters<PlannerMap['overlay']>[2] = () => [
  {
    id: 'rg-route-casing',
    type: 'line',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#fff', 'line-opacity': 0.95, 'line-width': 8 },
  },
  {
    id: 'rg-route-line',
    type: 'line',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': routeLineColor(), 'line-width': 4 },
  },
];
/** What draws the route and lets a person change it, once there is a map. */
function setup(
  map: PlannerMap,
  arranger: Arranger,
  route: MapRoute,
  events: MapEvents,
  analyses: AnalysesStore,
) {
  const crosshair = createCrosshair(map);
  const loupe = createLoupe(map);
  /** A stop from the route's line is being placed with the crosshair. */
  let inserting = false;
  const routeDrag = setupRouteDrag(map, {
    route: () => (crosshair.active ? null : (route.takesStop()?.route ?? null)),
    points: () => route.takesStop()?.points ?? [],
    insert: (index, coord) => events.inserted(index, coord),
    place: (index, coord) => {
      if (placementMode() !== 'crosshair') return false;
      const before = route.takesStop()?.route;
      inserting = true;
      crosshair.start(coord, index + 1, (chosen) => {
        inserting = false;
        // A later edit wins: the leg may not be there any more.
        if (chosen && route.takesStop()?.route === before)
          events.inserted(index, chosen);
      });
      return true;
    },
    loupe,
  });
  // The rules of a press on the map.
  setupPointMenu(map, {
    click: (coord) => {
      if (!route.aside()) events.pressed(coord);
    },
    editable: () => !crosshair.active,
    elevation: (coord) => analyses.all?.elevation.queryPoint(coord),
    dismiss: () => analyses.all?.elevation.closePoint() ?? false,
  });
  /** The turn chosen in the itinerary. */
  let turn: MapMarker | null = null;
  const showTurn = (at: Coord | null) => {
    turn?.remove();
    turn =
      at &&
      map.marker(at, {
        className: 'maneuver-marker',
        size: [24, 24],
        anchor: [12, 12],
        z: 5,
        apart: true,
      });
  };
  const popup = createPointPopup(map);
  let charts: ReturnType<typeof setupActivityCharts> | undefined;
  map.on('click', ({ originalEvent }: { originalEvent: Event }) => {
    showTurn(null);
    // A press on a marker opens its popup; any other closes it.
    if (!(originalEvent.target as Element).closest('.maplibregl-marker'))
      popup.close();
  });
  return {
    crosshair,
    loupe,
    routeDrag,
    trash: createTrash(map),
    popup,
    showTurn,
    activity: setupActivityMap(map, locale),
    /** Their place in the panel is there once an activity opens. */
    charts: () =>
      (charts ??= setupActivityCharts({ map, locale, group: ACTIVITY_GROUP })),
    weather: setupWeatherMarkers(map, arranger, (card) =>
      events.weatherChosen(card),
    ),
    offRoad: map.overlay('rg-unfollowable', RANK.highlight, () =>
      highlightLayers('rg-unfollowable-line'),
    ),
    line: map.overlay('rg-route', RANK.route, routeLayers),
    get inserting() {
      return inserting;
    },
  };
}

/** The map of the app (src/planner-map.ts) behind `MapPort`. */
export class MapLibrePort implements MapPort {
  private map: PlannerMap | null = null;
  private tools: ReturnType<typeof setup> | null = null;
  private fit: ReturnType<typeof createRouteFit> | null = null;
  /** The compass, which may ask before there is a map to turn. */
  private turned: (degrees: number) => void = () => undefined;
  private activity: Activity | null = null;
  private arranger: Arranger | null = null;
  private groups: ReturnType<typeof setupPointGroups> | null = null;
  private pins: PointPin[] = [];
  /** The point, by its key, that shows its own pin over the others there:
   * chosen in their list, while its popup is open, or being dragged. */
  private front: {
    key: number;
    dragged: boolean;
    together?: Together;
  } | null = null;
  private shown: MapPoints = { points: [], selected: 0, locked: false };
  /** The point the crosshair is placing, which it draws itself. */
  private picking = false;
  private placing: number | null = null;
  /** A finger or the mouse is down on the map. */
  private pressing = false;
  /** The points changed during that press: their markers wait for its end. */
  private stale = false;
  /** The finger, which hides what it drags, and not a mouse, is on the map. */
  private touch = false;
  constructor(
    private events: MapEvents,
    private route: MapRoute,
    private analyses: AnalysesStore,
    private style: Parameters<typeof setupMapLayers>[1],
  ) {}

  attach(host: HTMLElement): void {
    if (this.map) return;
    const { center, zoom } = localView();
    const map = (this.map = new PlannerMap(host, center, zoom));
    if (import.meta.env.DEV || import.meta.env.TESTED)
      (window as unknown as { plannerMap: PlannerMap }).plannerMap = map;
    map.makeRoom = () => this.events.crowded();
    const fit = (this.fit = createRouteFit(map, this.route.whole));
    const arranger = (this.arranger = createArranger(map));
    this.tools = setup(map, arranger, this.route, this.events, this.analyses);
    this.tools.popup.onClose(() => {
      if (!this.front || this.front.dragged) return;
      this.front = null;
      arranger.soon();
    });
    this.groups = setupPointGroups(map, {
      arranger,
      pins: () => this.pins,
      alone: () => {
        const at = this.shown.points.findIndex(
          ({ key }) => key === this.front?.key,
        );
        return at < 0 ? null : { index: at, dragged: this.front!.dragged };
      },
      choose: (index, together) => {
        this.events.chosen(index);
        const { key } = this.shown.points[index];
        this.front = { key, dragged: false, together };
        arranger.now();
        this.offer(index);
      },
      focus: (coords, maxZoom) => fit.focus(coords, maxZoom),
    });
    map.on('click', ({ originalEvent }: { originalEvent: Event }) => {
      if (!(originalEvent.target as Element).closest('.maplibregl-marker'))
        this.groups?.close();
    });
    this.analyses.start((app) =>
      setupRouteAnalyses(map, {
        ...app,
        arranger,
        fit: () => fit.fit(),
        focus: (coords) => fit.focus(coords),
      }),
    );
    this.followPress(map.container);
    startView(map, {
      hasRoute: () => this.route.whole().length > 0,
      covered: () =>
        compactLayout()
          ? document.getElementById('sheet')!.getBoundingClientRect().height
          : 0,
    });
    setupMapLayers(map, this.style);
    map.on('rotate', () => this.turned(map.getBearing()));
    window.addEventListener('resize', () => map.resize());
    map.ready((gl) =>
      gl.getCanvas().setAttribute('aria-describedby', 'map-note'),
    );
  }
  private followPress(container: HTMLElement): void {
    container.addEventListener(
      'pointerdown',
      ({ pointerType }) => {
        this.touch = pointerType !== 'mouse';
        this.pressing = true;
      },
      { capture: true, passive: true },
    );
    for (const end of ['pointerup', 'pointercancel'])
      window.addEventListener(
        end,
        () => {
          this.pressing = false;
          setTimeout(() => {
            if (this.stale && !this.pressing) this.draw();
          });
        },
        { capture: true },
      );
  }
  showRoute(route: Route | null): void {
    this.tools?.line((route?.segments ?? []).map((s) => lineFeature(s)));
    this.tools?.showTurn(null);
    this.tools?.routeDrag.reset();
  }
  showActivity(activity: Activity | null): void {
    const { tools, analyses } = this;
    if (!tools || activity === this.activity) return;
    if (this.activity) {
      tools.activity.clear();
      tools.charts().clear();
    }
    this.activity = activity;
    this.closePopups();
    if (activity) tools.activity.show(activity);
    analyses.all?.overlays.activityChanged();
    if (!activity) return;
    tools.charts().open(activity);
    tools.activity.placePeaks();
  }
  showWeather(marks: readonly WeatherMark[]): void {
    this.tools?.weather.show([...marks]);
  }
  findWeather(card: string): void {
    this.tools?.weather.focus(card);
  }
  showTurn(at: Coord): void {
    const { map } = this;
    if (!map) return;
    map.stop();
    map.setView(at, Math.max(map.getZoom(), 16));
    this.tools!.showTurn(at);
  }
  showOffRoad(stretches: Coord[][]): void {
    this.tools?.offRoad(stretches.map((coords) => lineFeature(coords)));
  }
  frameClose(coords: Coord[]): void {
    this.map?.fit(coords, { padding: this.fit!.padding(), maxZoom: 16 });
  }
  rewrite(): void {
    if (this.tools?.crosshair.active) this.tools.crosshair.cancel();
    this.draw();
    if (!this.activity) return;
    this.tools?.activity.refresh(this.activity);
    this.tools?.charts().refresh(this.activity);
  }
  showPoints(shown: MapPoints): void {
    // The same as drawn: a marker that has the focus keeps it.
    if (JSON.stringify(shown) === JSON.stringify(this.shown)) return;
    const places = ({ points }: MapPoints) =>
      points.map(({ key, coord }) => `${key} ${String(coord)}`).join();
    if (places(shown) !== places(this.shown)) this.closePopups();
    this.shown = shown;
    const { crosshair, inserting } = this.tools ?? {};
    const placed =
      this.placing === null
        ? inserting
        : shown.points.some(({ key }) => key === this.placing);
    if (crosshair?.active && !this.picking && (shown.locked || !placed))
      crosshair.cancel();
    // A marker drawn again under a finger would lose its drag: after it.
    this.stale = true;
    if (!this.pressing) this.draw();
  }
  private draw(): void {
    this.stale = false;
    const { points } = this.shown;
    const held = this.pins.find(
      ({ marker }) => marker.element === document.activeElement,
    )?.key;
    for (const { marker } of this.pins) marker.remove();
    this.pins = this.picking
      ? []
      : points.flatMap(({ key, coord }, index) =>
          coord && key !== this.placing ? [this.pin(index, coord)] : [],
        );
    this.arranger?.now();
    // The focus stays on the point it was on, drawn anew.
    const at = points.findIndex(({ key }) => key === held);
    if (at >= 0) this.map!.refocus(this.groups!.pinOf(at));
  }
  choose(index: number, done: (chosen: Coord) => void): void {
    const { key, coord } = this.shown.points[index];
    if (!this.map || !this.tools || this.shown.locked) return;
    const { crosshair } = this.tools;
    crosshair.cancel();
    this.placing = key;
    this.draw();
    crosshair.start(coord ?? this.center(), index + 1, (chosen) => {
      this.placing = null;
      this.draw();
      if (chosen) done(chosen);
    });
  }
  pick(coord: Coord, done: (chosen: Coord | null) => void): void {
    if (!this.tools) return done(coord);
    const { crosshair } = this.tools;
    crosshair.cancel();
    this.picking = true;
    this.closePopups();
    this.draw();
    addEventListener('popstate', crosshair.cancel);
    crosshair.start(coord, null, (chosen) => {
      removeEventListener('popstate', crosshair.cancel);
      this.picking = false;
      this.draw();
      done(chosen);
    });
  }
  cancelPlacing(): void {
    this.tools?.crosshair.cancel();
  }
  /** Whether a point can leave the route from the map. */
  private get removable(): boolean {
    return (
      !this.shown.locked && !this.route.aside() && this.shown.points.length > 2
    );
  }
  private closePopups(): void {
    this.tools?.popup.close();
    this.groups?.close();
  }
  /**
   * Offers what can be done to the point, with the way back to the list it was
   * chosen in. False: there is nothing.
   */
  private offer(index: number): boolean {
    const { points, locked } = this.shown;
    // The one in front of others goes back among them as another is used.
    if (this.front && this.front.key !== points[index].key) {
      this.front = null;
      this.arranger!.soon();
    }
    const together = this.front?.together;
    if (!this.removable && !together) {
      // Another point's may be open.
      this.tools!.popup.close();
      return false;
    }
    this.tools!.popup.show({
      coord: points[index].coord!,
      number: index + 1,
      name: points[index].title,
      role: pointRole(index, points.length),
      remove: this.removable ? () => this.events.removed(index) : undefined,
      move:
        !locked && placementMode() === 'crosshair'
          ? () => this.events.placing(index)
          : undefined,
      together,
    });
    return true;
  }
  private pin(index: number, coord: Coord): PointPin {
    const { events } = this;
    const { trash, popup, loupe } = this.tools!;
    const { points, selected, locked } = this.shown;
    const { key } = points[index];
    const { title } = points[index],
      name = t(title);
    const byCrosshair = placementMode() === 'crosshair';
    const head = document.createElement('span');
    const number = document.createElement('b');
    number.textContent = String(index + 1);
    head.append(number);
    const marker = this.map!.marker(coord, {
      className: `route-marker ${index === selected ? 'active' : ''}`,
      html: head,
      size: [2 * PIN_RADIUS, 38],
      anchor: [PIN_RADIUS, PIN_TOP],
      draggable: !locked && !byCrosshair,
      interactive: true,
      z: 6,
      framed: true,
    });
    const { element } = marker;
    const tip = document.createElement('div');
    tip.className = 'marker-tooltip';
    tip.textContent = name;
    element.append(tip);
    // The number drawn on it first, so voice control finds it.
    element.setAttribute('aria-label', `${index + 1}, ${name}`);

    // A drag ends with a click on the marker, which chooses nothing.
    let dragged = false;
    element.addEventListener('click', (event) => {
      event.stopPropagation();
      if (dragged) {
        dragged = false;
        return;
      }
      events.chosen(index);
      // With only two points the crosshair starts at once.
      if (!this.offer(index) && byCrosshair && !locked) events.placing(index);
    });
    element.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      event.stopPropagation();
      events.chosen(index);
      this.offer(index);
    });
    clickByKeys(element);
    element.addEventListener('keydown', (event) => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') return;
      event.preventDefault();
      if (this.removable) events.removed(index);
    });
    // Dropped on the trash zone, the point leaves the route.
    let overTrash = false;
    marker.on('dragstart', () => {
      dragged = true;
      this.front = { key, dragged: true };
      popup.close();
      this.arranger!.soon();
      if (this.removable) trash.show();
      if (this.touch) loupe.move(marker.getCoord());
    });
    marker.on('drag', () => {
      overTrash = trash.over(marker.getCoord());
      element.classList.toggle('over-trash', overTrash);
      if (!this.touch) return;
      if (overTrash) loupe.hide();
      else loupe.move(marker.getCoord());
    });
    marker.on('dragend', () => {
      loupe.hide();
      trash.hide();
      // The click that may follow a mouse drag comes at once, if at all.
      setTimeout(() => (dragged = false), 0);
      this.front = null;
      if (overTrash) events.removed(index);
      else events.moved(index, marker.getCoord());
      this.arranger!.soon();
    });
    return { marker, key, index, title, selected: index === selected };
  }
  frame(unlessShown = false): void {
    if (unlessShown && this.fit?.shows(this.route.whole())) return;
    this.fit?.fit();
  }
  center(): Coord {
    return this.map?.getCenter() ?? localView().center;
  }
  panTo(coord: Coord): void {
    this.map?.panTo(coord);
  }
  ready(done: () => void): void {
    this.map?.ready(done);
  }
  zoomBy(levels: number): void {
    this.map?.zoomBy(levels);
  }
  onTurned(turned: (degrees: number) => void): void {
    this.turned = turned;
  }
  northUp(): void {
    this.map?.gl()?.resetNorth();
  }
  resize(): void {
    this.map?.resize();
  }
}
