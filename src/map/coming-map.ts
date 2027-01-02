import type { Activity } from '../activity';
import type { Coord, Route } from '../core';
import { localView } from '../default-view';
import { byId, whileFocusStays } from '../dom';
import { lastPress } from '../last-press';
import { onlineAttempt } from '../offline';
import { keepBrowserMenuOff } from '../tap-hold';
import type { WeatherMark } from '../weather-cards';
import type { MapPoints, MapPort } from './port';

/** The map's tools that its own code wires, and not React (MapTools): one
 * pressed before that is there does its work then, unless something else was
 * done since. */
const WIRED = '#locate, #layers-toggle';
const ZOOM = '#zoom-in, #zoom-out';

/**
 * The map while its own code is on the way, and the one the app knows from
 * then on: what draws on the map is a file apart, which the panel does without
 * and only `start` runs. What is asked of the map meanwhile is
 * done once it is there, in the same order.
 */
export class ComingMap implements MapPort {
  private map: MapPort | null = null;
  /** A later choice of a place, or leaving Plan, drops one still waiting. */
  private placing = 0;
  private asked: ((map: MapPort) => void)[] = [];
  /** A file that failed offline is asked for once more (docs/NETWORK.md). */
  private whenOnline = onlineAttempt();
  private settle!: () => void;
  /** Resolves once the map is there, or could not be loaded. */
  readonly settled = new Promise<void>((resolve) => (this.settle = resolve));
  constructor(private load: () => Promise<MapPort>) {}
  /** Loads the map: once, as the page starts (src/app/main.tsx). */
  start(): void {
    void this.load()
      .then(
        (map) => {
          this.map = map;
          for (const ask of this.asked.splice(0)) ask(map);
        },
        () => {
          // The words of a map whose library did not load (map-layers.ts).
          const notice = byId('map-no-style');
          notice.hidden = false;
          this.whenOnline(() => {
            notice.hidden = true;
            this.start();
          });
        },
      )
      .finally(() => this.settle());
  }
  private ask(what: (map: MapPort) => void): void {
    if (this.map) what(this.map);
    else this.asked.push(what);
  }
  attach(host: HTMLElement): void {
    keepBrowserMenuOff(host);
    const pressed = lastPress((target) => target.closest<HTMLElement>(WIRED));
    // The zoom waits for more: for MapLibre, which comes later.
    const zoomed = lastPress((target) => target.closest<HTMLElement>(ZOOM));
    this.ask((map) => {
      const tools = pressed();
      map.attach(host);
      for (const tool of tools) tool.click();
      map.ready(() => {
        const levels = zoomed().map(({ id }) => (id === 'zoom-in' ? 1 : -1));
        const level = levels.reduce((sum, one) => sum + one, 0);
        if (level) map.zoomBy(level);
      });
    });
  }
  showRoute(route: Route | null): void {
    this.ask((map) => map.showRoute(route));
  }
  showPoints(points: MapPoints): void {
    this.ask((map) => map.showPoints(points));
  }
  choose(index: number, done: (chosen: Coord) => void): void {
    const revision = ++this.placing;
    this.ask((map) => {
      if (revision === this.placing) map.choose(index, done);
    });
  }
  pick(coord: Coord, done: (chosen: Coord | null) => void): void {
    this.placing++;
    if (this.map) this.map.pick(coord, done);
    else done(coord);
  }
  cancelPlacing(): void {
    this.placing++;
    this.map?.cancelPlacing();
  }
  /** Whether the map's file has come. */
  get here(): boolean {
    return this.map !== null;
  }
  showActivity(activity: Activity | null): void {
    this.ask((map) => map.showActivity(activity));
  }
  showWeather(marks: readonly WeatherMark[]): void {
    this.ask((map) => map.showWeather(marks));
  }
  findWeather(card: string): void {
    this.ask(whileFocusStays((map) => map.findWeather(card)));
  }
  showTurn(at: Coord): void {
    this.ask((map) => map.showTurn(at));
  }
  showOffRoad(stretches: Coord[][]): void {
    this.ask((map) => map.showOffRoad(stretches));
  }
  frameClose(coords: Coord[]): void {
    this.ask((map) => map.frameClose(coords));
  }
  rewrite(): void {
    this.ask((map) => map.rewrite());
  }
  frame(unlessShown?: boolean): void {
    this.ask((map) => map.frame(unlessShown));
  }
  center(): Coord {
    return this.map?.center() ?? localView().center;
  }
  panTo(coord: Coord): void {
    this.ask((map) => map.panTo(coord));
  }
  ready(done: () => void): void {
    this.ask((map) => map.ready(done));
  }
  /** Before the map is there its buttons are heard in `attach`. */
  zoomBy(levels: number): void {
    this.map?.zoomBy(levels);
  }
  onTurned(turned: (degrees: number) => void): void {
    this.ask((map) => map.onTurned(turned));
  }
  northUp(): void {
    this.ask((map) => map.northUp());
  }
  resize(): void {
    this.ask((map) => map.resize());
  }
}
