import type { Coord } from './core';
import type { LabelPlace, MapLabel } from './label-places';
import { coverBoxes, coverParts, mapCovers } from './map-covers';
import {
  layOut,
  type CrossingMark,
  type CrossingPlace,
  type Forecast,
  type ForecastPlace,
  type Layout,
  type Pin,
  type PinGroup,
} from './map-layout';
import type { Box, MapPopup, Pixel, PlannerMap } from './planner-map';

/**
 * Keeps what marks the planned route on the map from hiding itself: asks each
 * kind of mark what it has, places all of them together (src/map-layout.ts)
 * and gives each its places back, at every change of them, of the view and of
 * the interface over the map, and on every frame of a movement.
 */

/** Something with a place on the map, given without its pixels. */
type Placed<T extends { at: Pixel }> = Omit<T, 'at'> & { coord: Coord };

interface Arranged {
  pins?: {
    /** `alone`: the one that keeps its own pin. */
    read: () => { list: Placed<Pin>[]; alone: number | null };
    draw: (groups: PinGroup[], pins: Pin[]) => void;
  };
  forecasts?: {
    /** `wanted`: the one that has to show, being looked for or in use. */
    read: () => { list: Placed<Forecast>[]; wanted: number | null };
    draw: (places: (ForecastPlace | null)[]) => void;
  };
  labels?: {
    read: () => (Omit<MapLabel, 'point' | 'now'> & { coord: Coord })[];
    draw: (places: (LabelPlace | null)[]) => void;
  };
  crossings?: {
    read: () => Placed<CrossingMark>[];
    draw: (places: (CrossingPlace | null)[]) => void;
  };
}
export interface Arranger {
  /** Adds a kind of mark. */
  join: (part: Arranged) => void;
  /** Places everything now. */
  now: () => void;
  /** Places everything before the next frame, once for many changes. */
  soon: () => void;
}

/** What a popup shares of its foot with the marks beside its place, px. */
const UNDER_POPUP = 6;
/** What placing everything may take of a movement's frame, ms, and how many
 * times as long it rests after taking more. */
const FRAME = 16,
  REST = 2;

export function createArranger(map: PlannerMap): Arranger {
  const parts: Arranged = {};
  let covers: Box[] = [],
    popup: ReturnType<MapPopup['reach']> = null,
    font = '',
    last: Layout | null = null;
  const widths = new Map<string, number>();
  const canvas = document.createElement('canvas').getContext('2d')!;
  /** The width of a shared pin: its words, 9 px beside them and its edge. */
  const widthOf = (label: string) => {
    const known = widths.get(label);
    if (known) return known;
    canvas.font = `700 12px ${font}`;
    const width = Math.ceil(canvas.measureText(label).width) + 24;
    widths.set(label, width);
    return width;
  };
  function measure() {
    covers = coverBoxes(map.container);
    popup = map.popup?.reach() ?? null;
    const now = getComputedStyle(map.container).fontFamily;
    if (now !== font) widths.clear();
    font = now;
  }
  /** `moving`: a frame of a movement, in which what is clear stays. */
  function arrange(moving: boolean) {
    if (!map.gl() || map.soloed) return;
    const { pins, forecasts, labels, crossings } = parts;
    const at = (coord: Coord) => map.project(coord)!;
    const points = pins?.read() ?? { list: [], alone: null },
      sky = forecasts?.read() ?? { list: [], wanted: null },
      heights = labels?.read() ?? [],
      roads = crossings?.read() ?? [];
    const before =
      moving &&
      last &&
      last.forecasts.length === sky.list.length &&
      last.labels.length === heights.length &&
      last.crossings.length === roads.length
        ? last
        : null;
    // The open popup goes with the map.
    const over = popup && at(popup.coord);
    const tips = points.list.map(({ coord, number }) => ({
        at: at(coord),
        number,
      })),
      { x: width, y: height } = map.size();
    last = layOut(
      {
        width,
        height,
        covers: over
          ? [
              ...covers,
              {
                left: over.x + popup!.box.left,
                top: over.y + popup!.box.top,
                right: over.x + popup!.box.right,
                // The marks beside its place stay there.
                bottom: over.y + popup!.box.bottom - UNDER_POPUP,
              },
            ]
          : covers,
        points: tips,
        alone: points.alone,
        widthOf,
        forecasts: sky.list.map((f) => ({ ...f, at: at(f.coord) })),
        wanted: sky.wanted,
        labels: heights.map(({ coord, ...size }, i) => ({
          ...size,
          point: at(coord),
          now: before?.labels[i] ?? null,
        })),
        crossings: roads.map(({ kind, coord }) => ({ kind, at: at(coord) })),
        marks: map.apart(),
      },
      before,
    );
    pins?.draw(last.pins, tips);
    forecasts?.draw(last.forecasts);
    labels?.draw(last.labels);
    crossings?.draw(last.crossings);
  }
  let frame = 0;
  const now = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!map.gl()) return;
    measure();
    arrange(false);
  };
  const soon = () => {
    frame ||= requestAnimationFrame(now);
  };
  map.on('movestart', measure);
  // A map crowded with marks may take longer than a frame: it then skips some,
  // so the movement itself stays smooth.
  let ready = 0;
  map.on('move', () => {
    const start = performance.now();
    if (start < ready) return;
    arrange(true);
    const took = performance.now() - start;
    ready = took > FRAME ? start + took * (1 + REST) : 0;
  });
  map.on('moveend', now);
  map.on('resize', soon);
  map.apartChanged = soon;
  // What stands over the map comes, goes and changes its size; what stands on
  // the sheet follows its height a frame later.
  const changes = new ResizeObserver(soon);
  const watch = () => {
    for (const part of new Set([...mapCovers(), ...coverParts()]))
      changes.observe(part);
  };
  map.ready(() => {
    watch();
    soon();
  });
  return {
    join(part) {
      Object.assign(parts, part);
    },
    now,
    soon,
  };
}
