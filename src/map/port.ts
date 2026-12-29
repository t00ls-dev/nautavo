import type { Activity } from '../activity';
import type { Coord, Route } from '../core';
import type { WeatherMark } from '../weather-cards';

/** A point of the route, in its order, as the map takes it. */
interface MapPoint {
  /** The same while the point is in the route, wherever it moves in it. */
  key: number;
  /** Null: it has no place yet, or its field holds text that is none. */
  coord: Coord | null;
  /** What the map calls it, beside its number: English source text. */
  title: string;
}
/** The points of the route, and what may be done to them. */
export interface MapPoints {
  points: readonly MapPoint[];
  selected: number;
  locked: boolean;
}
/** What a person does on the map, by a point's place in the route. */
export interface MapEvents {
  /** A press on the map itself, by a mouse. */
  pressed(coord: Coord): void;
  chosen(index: number): void;
  moved(index: number, coord: Coord): void;
  removed(index: number): void;
  /** A stop put on the route's line, to go in the route at `index`. */
  inserted(index: number, coord: Coord): void;
  /** The point is to be placed with the crosshair (`choose`). */
  placing(index: number): void;
  /** The weather of a card (its id) is asked for by its marker. */
  weatherChosen(card: string): void;
  /** What opened on the map has no room beside an open sheet. */
  crowded(): void;
}
/** What the map asks of the route as something is done on it. */
export interface MapRoute {
  /** All that is on screen to frame; the map opens on it, if on anything. */
  whole: () => Coord[];
  /** The route whose line takes a new stop now, with its points, or null. */
  takesStop: () => { route: Route; points: Coord[] } | null;
  /** Whether something else is on the map, which leaves its points alone. */
  aside: () => boolean;
}
/**
 * All the app knows of its map: no component or session names MapLibre. The
 * map is made once, in the element it is attached to, and stays there for as
 * long as the document does.
 */
export interface MapPort {
  attach(host: HTMLElement): void;
  /** The route's line, with the arrows of its direction. */
  showRoute(route: Route | null): void;
  showPoints(points: MapPoints): void;
  /**
   * Sets point `index` with a crosshair fixed at the middle of the map, from
   * where the point is or, without a place, where the map is; `done` gets the
   * place chosen. Removing the point or locking the route ends it.
   */
  choose(index: number, done: (chosen: Coord) => void): void;
  /**
   * Picks a location on the existing map without editing the route: null when
   * canceled, and `coord` itself where there is no map to pick on.
   */
  pick(coord: Coord, done: (chosen: Coord | null) => void): void;
  /** Ends the crosshair, whatever it was placing, as its Cancel does. */
  cancelPlacing(): void;
  /** The recorded track of an open activity, alone on the map, or none. */
  showActivity(activity: Activity | null): void;
  /** The weather of the route, by the cards of the panel. */
  showWeather(marks: readonly WeatherMark[]): void;
  /** Brings the marker of a card close enough to stand on its own. */
  findWeather(card: string): void;
  /** Marks where a turn is, until the next press on the map. */
  showTurn(at: Coord): void;
  /** Marks the stretches of a track that no road explains. */
  showOffRoad(stretches: Coord[][]): void;
  /** Frames a part of the route, closer than the whole of it. */
  frameClose(coords: Coord[]): void;
  /** Its texts, units and markers again, as the preferences now have them. */
  rewrite(): void;
  /** Frames all of it clear of the panel; `unlessShown`, if any is hidden. */
  frame(unlessShown?: boolean): void;
  center(): Coord;
  panTo(coord: Coord): void;
  /** Runs `done` now, or once there is a map to move. */
  ready(done: () => void): void;
  /** For the zoom's buttons: closer, or farther with a negative number. */
  zoomBy(levels: number): void;
  /** Follows how far the map is turned from north, in degrees. */
  onTurned(turned: (degrees: number) => void): void;
  northUp(): void;
  resize(): void;
}
