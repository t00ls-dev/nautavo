import type { Activity } from '../../src/activity';
import type { Coord, Route } from '../../src/core';
import { localView } from '../../src/default-view';
import { byId } from '../../src/dom';
import { onlineAttempt } from '../../src/offline';
import { keepBrowserMenuOff } from '../../src/tap-hold';
import type { WeatherMark } from '../../src/weather-cards';
import type { MapPoints, MapPort } from './port';

/** The map's tools that its own code wires, and not React (MapTools): one
 * pressed before that is there does its work then. */
const WIRED = '#locate, #layers-toggle';

/**
 * The map while its own code is on the way, and the one the app knows from
 * then on: what draws on the map is a file apart, which the panel does without
 * and only `start` runs. What is asked of the map meanwhile is
 * done once it is there, in the same order.
 */
export class ComingMap implements MapPort {
  private map: MapPort | null = null;
  private asked: ((map: MapPort) => void)[] = [];
  /** A file that failed offline is asked for once more (docs/NETWORK.md). */
  private whenOnline = onlineAttempt();
  private settle!: () => void;
  /** Resolves once the map is there, or could not be loaded. */
  readonly settled = new Promise<void>((resolve) => (this.settle = resolve));
  constructor(private load: () => Promise<MapPort>) {}
  /** Loads the map: once, as the page starts (react/app/main.tsx). */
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
    let pressed: HTMLElement | null | undefined;
    const keep = ({ target }: Event) => {
      pressed = (target as Element).closest<HTMLElement>(WIRED) ?? pressed;
    };
    host.addEventListener('click', keep);
    this.ask((map) => {
      host.removeEventListener('click', keep);
      map.attach(host);
      pressed?.click();
    });
  }
  showRoute(route: Route | null): void {
    this.ask((map) => map.showRoute(route));
  }
  showPoints(points: MapPoints): void {
    this.ask((map) => map.showPoints(points));
  }
  choose(index: number, done: (chosen: Coord) => void): void {
    this.ask((map) => map.choose(index, done));
  }
  showActivity(activity: Activity | null): void {
    this.ask((map) => map.showActivity(activity));
  }
  showWeather(marks: readonly WeatherMark[]): void {
    this.ask((map) => map.showWeather(marks));
  }
  findWeather(card: string): void {
    this.ask((map) => map.findWeather(card));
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
  zoomIn(): void {
    this.ask((map) => map.zoomIn());
  }
  zoomOut(): void {
    this.ask((map) => map.zoomOut());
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
