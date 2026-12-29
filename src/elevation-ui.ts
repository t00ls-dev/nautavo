import {
  highlightLayers,
  MapPopup,
  type MapMarker,
  type PlannerMap,
} from './planner-map';
import { boxIn, coverBoxes } from './map-covers';
import { lineFeature, RANK } from './map-features';
import { countdown, retryIn, UsageLimitError } from './open-meteo-budget';
import { detectClimbs, hardestClimb, type Climb } from './climbs';
import type { Coord, Route, State } from './core';
import { departureOf } from './departure';
import { byId as $, SVG_NS } from './dom';
import { focusQuietly } from './focus-ring';
import { icon, iconControl } from './icons';
import { t } from './i18n';
import {
  cumulativeClimb,
  levelStructures,
  elevationExtremes,
  elevationStats,
  profileFromTrack,
  samplePlan,
  smoothProfile,
  type ElevationSource,
  type ProfilePoint,
  knownSamples,
} from './elevation';
import { fetchElevations } from './open-meteo';
import {
  indexTrack,
  legDistances,
  pointAtDistance,
  trackSlice,
} from './track-position';
import { liveRegion } from './live-region';
import { onlineAttempt } from './offline';
import type { LegendStatus } from './route-overlays';
import { travelTimeSeconds } from './travel-time';
import { distanceLabel, elevationLabel, milepostLabel } from './units';
import { distanceUnits } from './unit-preferences';
import {
  chartAxis,
  chartFrame,
  profileChart,
  type ChartPoint,
} from './profile-chart';

/**
 * Elevation row in the route summary: profile chart and statistics. Recorded
 * GPX elevations are used locally; otherwise elevation is requested only when
 * the row is opened. The chart cursor shows the point on the map; the
 * highest and lowest points are marked while the row is open. The map point
 * menu asks for the elevation of one point, one request per explicit choice.
 */

const HEIGHT = 90,
  PAD = 4;
/** Quiet time before fetching elevation for a new route while the row is open. */
const SETTLE_MS = 2000;
/**
 * A climb's summit this close (along the route, meters) to the highest point
 * is that point: its label stands for both, so the map shows one mark.
 */
const SAME_SUMMIT = 500;

/** Room a height's label keeps from the map's edges and tools, px. */
const EXTREME_EDGE = 8;

export function setupElevation(
  map: PlannerMap,
  deps: {
    state: () => State;
    endpoint: () => string;
    /** Recorded elevations for an imported route, if any. */
    recorded: (route: Route) => (number | null)[][] | undefined;
    /** The device's average speed in km/h, for climb passage times. */
    speed: () => number;
    /** Frames coordinates on the map, clear of the interface over it. */
    focus: (coords: Coord[]) => void;
    /** Another explicit user choice needs the profile (the Grade coloring). */
    wanted?: () => boolean;
    /** Called when a profile arrives or is reset, so its users redraw. */
    onProfile?: () => void;
    /** Called when the loading message changes (loading, failed, done). */
    onStatus?: () => void;
    /**
     * Tunnels and bridges along the route (along-track meters), when the road
     * attributes are loaded: a terrain profile is levelled across them.
     */
    structures?: () => { from: number; to: number }[] | null;
  },
) {
  const details = $<HTMLDetailsElement>('elevation'),
    chart = $('elevation-chart'),
    stats = $('elevation-stats'),
    status = $('elevation-status'),
    retry = $<HTMLButtonElement>('elevation-retry');
  /** A profile that failed offline waits for the connection (one attempt). */
  const whenOnline = onlineAttempt();
  /** Markers of one kind, removed together. */
  const group = () => {
    const items: MapMarker[] = [];
    return {
      add: (marker: MapMarker) => items.push(marker),
      clearLayers: () => items.splice(0).forEach((m) => m.remove()),
    };
  };
  const cursorLayer = group();
  // The climb chosen in the list, highlighted on the map and in the chart.
  const setClimbLine = map.overlay('rg-climb', RANK.highlight, () =>
    highlightLayers('rg-climb-line'),
  );
  const climbMarks = group();
  const climbLayer = {
    clearLayers() {
      setClimbLine([]);
      climbMarks.clearLayers();
    },
  };
  // Highest and lowest points of the profile, while the row is open: labels
  // below the route (route point pins stand above it), over the chosen climb.
  const extremesLayer = group();
  /** The labels on the map, slid sideways to stay inside it (#297). */
  let extremeChips: HTMLElement[] = [];
  function keepExtremesInside() {
    const { container } = map,
      covers = coverBoxes(container);
    for (const chip of extremeChips) {
      chip.style.removeProperty('--shift');
      const { left, top, right, bottom } = boxIn(container, chip);
      // Clear of the map's tools too, where one is beside it.
      const end = covers
        .filter((cover) => cover.top < bottom && cover.bottom > top)
        .filter((cover) => cover.left > (left + right) / 2)
        .reduce((least, cover) => Math.min(least, cover.left), map.size().x);
      const shift =
        Math.max(0, EXTREME_EDGE - left) ||
        Math.min(0, end - EXTREME_EDGE - right);
      if (shift) chip.style.setProperty('--shift', `${shift}px`);
    }
  }
  // Measured in the next frame: markers take their new place after this
  // listener runs.
  let framed = 0;
  map.on('move', () => {
    if (!extremeChips.length || framed) return;
    framed = requestAnimationFrame(() => {
      framed = 0;
      keepExtremesInside();
    });
  });
  let selected = -1,
    settle: ReturnType<typeof setTimeout> | undefined,
    cancelWait = () => {},
    /** The single automatic retry after a usage limit was already used. */
    retried = false;
  let route: Route | null = null,
    /** The profile as loaded; `shown` levels tunnels and bridges. */
    profile: ProfilePoint[] | null = null,
    fromService = false,
    controller: AbortController | undefined;

  const locale = () => (deps.state().language === 'pt' ? 'pt-BR' : 'en');
  /** The profile is loaded only while the row is open or a user of it is on. */
  const needed = () => details.open || !!deps.wanted?.();
  const units = () => distanceUnits();

  /**
   * Along-track distance of each route point, so samples restart at every
   * point and an edit changes only the samples of the legs next to it.
   */
  function legBounds(target: Route): number[] {
    const points = (
      target.snapped ?? deps.state().points.map((p) => p.coord)
    ).filter((c): c is Coord => !!c);
    return legDistances(target.segments, points);
  }

  /** What the line says, in English: the page has it translated. */
  let line = { text: '', error: false, counting: false };
  /** `counting`: the seconds of a wait already said, which go by unsaid. */
  function message(text: string, error = false, counting = false) {
    line = { text, error, counting };
    status.textContent = text;
    status.classList.toggle('error', error);
    if (counting) status.setAttribute('aria-busy', 'true');
    else status.removeAttribute('aria-busy');
    retry.hidden = !error;
    deps.onStatus?.();
  }

  async function load() {
    if (!route || !needed() || profile) return render();
    const recorded = deps.recorded(route);
    if (recorded) {
      profile = smoothProfile(
        profileFromTrack(route.segments, recorded),
        'recorded',
      );
      fromService = false;
      deps.onProfile?.();
      return render();
    }
    controller?.abort();
    controller = new AbortController();
    const target = route,
      signal = controller.signal;
    const plan = samplePlan(target.segments, legBounds(target));
    message('Loading elevation…');
    try {
      const values = await fetchElevations(
        deps.endpoint(),
        plan.map((p) => p.coord),
        signal,
        () => route === target,
      );
      if (route !== target) return;
      profile = smoothProfile(knownSamples(plan, values), 'terrain');
      fromService = true;
      message('');
      deps.onProfile?.();
      render();
      retried = false;
    } catch (error) {
      if (route !== target || (error as Error).name === 'AbortError') return;
      // Usage limit: a live countdown, then one automatic retry. Refused again,
      // it counts down once more and only then offers the button, so repeated
      // taps cannot make the limit worse. Other errors show the button now.
      if (error instanceof UsageLimitError) {
        const again = !retried;
        retried = true;
        waitForLimit(target, error.wait, again);
        return;
      }
      retried = false;
      if (
        whenOnline(() => {
          if (route === target) void load();
        })
      ) {
        message(
          'No connection. The elevation will load when the connection returns.',
        );
        return;
      }
      message(
        error instanceof Error
          ? error.message
          : 'Elevation unavailable. Try again.',
        true,
      );
    }
  }

  /** "… Try again in 30s." counting down; then retries or offers the button. */
  function waitForLimit(target: Route, wait: number, retryAfter: boolean) {
    cancelWait();
    let counting = false;
    cancelWait = countdown(
      wait,
      (seconds) => {
        if (route !== target || !needed()) return cancelWait();
        message(
          `Elevation usage limit reached. ${retryIn(seconds * 1000)}`,
          false,
          counting,
        );
        counting = true;
      },
      () => {
        if (route !== target || !needed()) return;
        if (retryAfter) void load();
        else message('Elevation usage limit reached.', true);
      },
    );
  }

  /** The terrain profile levelled across tunnels and bridges, made once. */
  let levelled: {
    from: ProfilePoint[];
    with: unknown;
    profile: ProfilePoint[];
  } | null = null;
  function shown(): ProfilePoint[] | null {
    if (!profile || !fromService) return profile;
    const structures = deps.structures?.() ?? null;
    if (!structures) return profile;
    if (levelled?.from !== profile || levelled.with !== structures)
      levelled = {
        from: profile,
        with: structures,
        profile: levelStructures(profile, structures),
      };
    return levelled.profile;
  }
  function render() {
    // The point popup shows units and number formats too.
    renderPoint();
    chart.replaceChildren();
    stats.replaceChildren();
    const profile = shown();
    if (!route || !profile) return;
    const source = fromService ? 'terrain' : 'recorded';
    const summary = elevationStats(profile, source);
    if (!summary) {
      message('No elevation data for this route.');
      return;
    }
    const total = profile.at(-1)!.at || 1;
    // One filled area per GPX segment, so gaps stay as breaks.
    const parts: ChartPoint[][] = [];
    for (const p of profile)
      if (p.gap || !parts.length) parts.push([{ at: p.at, value: p.ele }]);
      else parts.at(-1)!.push({ at: p.at, value: p.ele });
    const { svg, x, guide, atPointer } = profileChart({
      parts,
      total,
      min: summary.min,
      max: Math.max(summary.max, summary.min + 1),
      height: HEIGHT,
      pad: PAD,
      className: 'elevation-svg',
    });
    const climbs = detectClimbs(profile, source);
    if (selected >= climbs.length) selected = -1;
    // Climb stretches shaded behind the profile; the chosen one stronger.
    const behind = svg.firstChild;
    climbs.forEach((climb, i) => {
      const band = document.createElementNS(SVG_NS, 'rect');
      band.setAttribute('x', x(climb.start).toFixed(1));
      band.setAttribute('y', '0');
      band.setAttribute(
        'width',
        Math.max(1, x(climb.end) - x(climb.start)).toFixed(1),
      );
      band.setAttribute('height', String(HEIGHT));
      band.classList.add('elevation-climb');
      if (i === selected) band.classList.add('selected');
      svg.insertBefore(band, behind);
    });
    const readout = document.createElement('p');
    readout.className = 'elevation-readout hint';
    const frame = chartFrame(
      svg,
      elevationLabel(summary.max, units(), locale()),
      elevationLabel(summary.min, units(), locale()),
    );
    const axis = chartAxis(
      distanceLabel(0, units(), locale()),
      distanceLabel(total, units(), locale()),
    );
    chart.append(frame, axis, readout);

    // Cursor: chart position → profile point and map marker.
    const index = indexTrack(route.segments);
    const climbed = cumulativeClimb(profile, source);
    const hide = () => {
      guide(null);
      readout.textContent = '';
      cursorLayer.clearLayers();
    };
    frame.onpointermove = (event) => {
      const at = atPointer(event);
      let n = 0;
      profile.forEach((p, i) => {
        if (Math.abs(p.at - at) < Math.abs(profile[n].at - at)) n = i;
      });
      const nearest = profile[n];
      guide(nearest.at);
      // Gain so far along the route, with the same noise threshold as the totals.
      readout.textContent = `${distanceLabel(nearest.at, units(), locale())} · ${elevationLabel(nearest.ele, units(), locale())} · Gain so far ${elevationLabel(climbed[n].ascent, units(), locale())} · Loss so far ${elevationLabel(climbed[n].descent, units(), locale())}`;
      const point = pointAtDistance(index, nearest.at, nearest.segment);
      cursorLayer.clearLayers();
      if (point)
        cursorLayer.add(
          map.marker(point.coord, {
            className: 'chart-cursor',
            size: [16, 16],
            anchor: [8, 8],
            z: 2,
          }),
        );
    };
    frame.onpointerleave = hide;

    const lines = [
      `Min ${elevationLabel(summary.min, units(), locale())} · Max ${elevationLabel(summary.max, units(), locale())} · Avg ${elevationLabel(summary.mean, units(), locale())}`,
      // Estimated total climbing for the whole route (and the matching loss).
      `Elevation gain ${elevationLabel(summary.ascent, units(), locale())} · Elevation loss ${elevationLabel(summary.descent, units(), locale())}`,
    ];
    const note = document.createElement('p');
    note.className = 'hint';
    note.textContent = fromService
      ? 'Elevation estimated from terrain.'
      : 'Recorded in the imported file.';
    stats.replaceChildren(
      ...lines.map((line) => {
        const p = document.createElement('p');
        p.textContent = line;
        return p;
      }),
      climbList(climbs),
      note,
    );
    showClimb(climbs[selected] ?? null, index, profile);
    showExtremes(index);
  }

  /**
   * Highest and lowest points on the map, labeled with their elevation. The
   * same values are in the statistics as text, so the markers are hidden
   * from assistive technology.
   */
  function showExtremes(index: ReturnType<typeof indexTrack>) {
    extremesLayer.clearLayers();
    extremeChips = [];
    const levelledProfile = shown();
    const extremes =
      levelledProfile && details.open && elevationExtremes(levelledProfile);
    if (!extremes) return;
    for (const [kind, point] of [
      ['highest', extremes.highest],
      ['lowest', extremes.lowest],
    ] as const) {
      const at = pointAtDistance(index, point.at, point.segment);
      if (!at) continue;
      const chip = document.createElement('span');
      chip.className = `map-extreme ${kind}`;
      const text = document.createElement('span');
      text.textContent = elevationLabel(point.ele, units(), locale());
      chip.append(icon('summit'), text);
      extremeChips.push(chip);
      extremesLayer.add(
        map.marker(at.coord, {
          className: 'map-extreme-marker',
          html: chip,
          size: [0, 0],
          anchor: [0, 0],
          z: 4,
        }),
      );
    }
    keepExtremesInside();
  }

  /**
   * Elevation of one map point, asked from the point menu: one request (or a
   * cache hit) per choice, shown in a popup at the point. A usage limit
   * counts down and asks once more by itself; refused again, or failed in
   * another way, it offers Try again.
   */
  type PointResult =
    | { kind: 'loading' }
    | { kind: 'value'; value: number }
    | { kind: 'none' }
    /** `again` asks once more, on a press; without it, it waits. */
    | { kind: 'message'; text: string; counting?: boolean; again?: () => void };
  const popup = new MapPopup(map, 'elevation-point-popup');
  let pointController: AbortController | undefined,
    pointResult: PointResult = { kind: 'loading' },
    cancelPointWait = () => {};
  const pointOpen = () => popup.open;

  // The same elements for every answer, so a control in them keeps the focus.
  const pointBox = document.createElement('div');
  pointBox.className = 'elevation-point';
  const pointHeader = document.createElement('div');
  pointHeader.className = 'elevation-point-header';
  const pointTitle = document.createElement('strong');
  pointTitle.textContent = 'Elevation here';
  const pointClose = document.createElement('button');
  pointClose.type = 'button';
  pointClose.className = 'elevation-point-close';
  iconControl(pointClose, 'close', 'Close', true);
  pointClose.onclick = () => {
    popup.close();
    map.focus();
  };
  pointHeader.append(pointTitle, pointClose);
  const pointValue = document.createElement('p');
  pointValue.className = 'elevation-point-value';
  const pointNote = document.createElement('p');
  pointNote.className = 'hint';
  pointNote.textContent = 'Elevation estimated from terrain.';
  const pointRetry = document.createElement('button');
  pointRetry.type = 'button';
  pointRetry.className = 'elevation-point-retry';
  pointRetry.textContent = 'Try again';
  pointRetry.onclick = () => {
    // It leaves as it asks.
    focusQuietly(pointClose);
    pointLive.clear();
    if (pointResult.kind === 'message') pointResult.again?.();
  };
  pointBox.append(pointHeader, pointValue, pointNote, pointRetry);

  function pointWords(): string {
    const result = pointResult;
    if (result.kind === 'loading') return 'Loading elevation…';
    if (result.kind === 'value')
      return `About ${elevationLabel(result.value, units(), locale())}`;
    return result.kind === 'none' ? 'No elevation data here.' : result.text;
  }
  /** The popup comes and goes: what it says is said apart from it. */
  const pointLive = liveRegion(map.container);
  const speakPoint = () =>
    pointLive.say(() => ({
      words: pointWords(),
      counting: pointResult.kind === 'message' && pointResult.counting,
    }));
  function answerPoint(result: PointResult) {
    pointResult = result;
    renderPoint();
  }
  function renderPoint() {
    if (!pointOpen()) return;
    const words = pointWords();
    pointValue.textContent = words;
    pointNote.hidden = pointResult.kind !== 'value';
    pointRetry.hidden = !(pointResult.kind === 'message' && pointResult.again);
    popup.setContent(pointBox);
    speakPoint();
  }
  async function askPoint(coord: Coord, retryAfterLimit: boolean) {
    pointController?.abort();
    const controller = new AbortController();
    pointController = controller;
    const current = () => pointController === controller && pointOpen();
    answerPoint({ kind: 'loading' });
    try {
      const [value] = await fetchElevations(
        deps.endpoint(),
        [coord],
        controller.signal,
        current,
      );
      if (!current()) return;
      answerPoint(
        value === null || value === undefined
          ? { kind: 'none' }
          : { kind: 'value', value },
      );
    } catch (error) {
      if (!current() || (error as Error).name === 'AbortError') return;
      if (error instanceof UsageLimitError) {
        let counting = false;
        cancelPointWait = countdown(
          error.wait,
          (seconds) => {
            if (!current()) return cancelPointWait();
            const text = `Elevation usage limit reached. ${retryIn(seconds * 1000)}`;
            answerPoint({ kind: 'message', text, counting });
            counting = true;
          },
          () => {
            if (!current()) return;
            if (retryAfterLimit) void askPoint(coord, false);
            else
              answerPoint({
                kind: 'message',
                text: 'Elevation usage limit reached.',
                again: () => void askPoint(coord, false),
              });
          },
        );
        return;
      }
      answerPoint({
        kind: 'message',
        text:
          error instanceof Error
            ? error.message
            : 'Elevation unavailable. Try again.',
        again: () => void askPoint(coord, true),
      });
    }
  }

  popup.onClose = () => {
    pointController?.abort();
    pointController = undefined;
    cancelPointWait();
    pointLive.clear();
  };

  /** Climbs in route order; one is marked as the hardest by score. */
  function climbList(climbs: Climb[]): HTMLElement {
    const box = document.createElement('div');
    box.className = 'climbs';
    if (!climbs.length) {
      const none = document.createElement('p');
      none.className = 'hint';
      none.textContent = 'No significant climbs on this route.';
      box.append(none);
      return box;
    }
    const heading = document.createElement('p');
    heading.className = 'climbs-heading';
    heading.textContent = `Climbs (${climbs.length})`;
    const list = document.createElement('ol');
    const hardest = hardestClimb(climbs);
    const leaving = departureOf(deps.state());
    const percent = (value: number) =>
      `${value.toLocaleString(locale(), { maximumFractionDigits: 1 })}%`;
    climbs.forEach((climb, i) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'climb';
      button.setAttribute('aria-pressed', String(i === selected));
      button.setAttribute('aria-controls', 'map');
      const parts = [
        milepostLabel(climb.start, units(), locale()),
        distanceLabel(climb.length, units(), locale()),
        `+${elevationLabel(climb.gain, units(), locale())}`,
        percent(climb.grade),
        `${t('max')} ${percent(climb.maxGrade)}`,
      ];
      if (leaving) {
        const time =
          Date.parse(leaving) +
          travelTimeSeconds(climb.start, deps.speed()) * 1000;
        parts.push(
          new Date(time).toLocaleTimeString(locale(), {
            hour: '2-digit',
            minute: '2-digit',
          }),
        );
      }
      // The hardest climb is marked by a small summit icon, not a wide badge,
      // so the row stays on one line; its name stays for screen readers.
      const mark =
        i === hardest ? icon('summit') : document.createElement('span');
      mark.classList.add('climb-mark');
      const text = document.createElement('span');
      text.textContent = parts.join(' · ');
      // Grid on an inner element: older Safari ignores grid on a <button>.
      const grid = document.createElement('span');
      grid.className = 'climb-grid';
      grid.append(mark, text);
      button.append(grid);
      if (climb.suspect) {
        const check = document.createElement('span');
        check.className = 'climb-check';
        check.textContent = 'Check: tunnel or bridge?';
        text.append(document.createElement('br'), check);
      }
      if (i === hardest) {
        const label = document.createElement('span');
        label.className = 'sr-only';
        label.textContent = 'Hardest';
        button.append(label);
        button.title = t('Hardest');
      }
      button.onclick = () => {
        selected = selected === i ? -1 : i;
        render();
        if (selected >= 0) focusClimb(climbs[selected]);
      };
      item.append(button);
      list.append(item);
    });
    box.append(heading, list);
    return box;
  }

  /** Chosen climb on the map: its stretch, start and summit. */
  function showClimb(
    climb: Climb | null,
    index: ReturnType<typeof indexTrack>,
    profile: ProfilePoint[],
  ) {
    climbLayer.clearLayers();
    if (!climb || !details.open) return;
    setClimbLine(
      trackSlice(index, climb.start, climb.end).map((part) =>
        lineFeature(part),
      ),
    );
    const segment = profile[climb.startIndex].segment;
    const start = pointAtDistance(index, climb.start, segment),
      summit = pointAtDistance(index, climb.end, segment);
    if (start)
      climbMarks.add(
        map.marker(start.coord, {
          className: 'climb-start',
          size: [16, 16],
          anchor: [8, 8],
          z: 1,
        }),
      );
    // The highest point's label already marks a summit there: one mark only.
    const highest = elevationExtremes(profile)?.highest;
    const labeled =
      !!highest &&
      highest.segment === segment &&
      Math.abs(highest.at - climb.end) <= SAME_SUMMIT;
    if (summit && !labeled) {
      const svg = icon('summit');
      climbMarks.add(
        map.marker(summit.coord, {
          className: 'climb-summit',
          html: svg,
          size: [26, 26],
          anchor: [13, 13],
          z: 1,
        }),
      );
    }
  }

  /** Frames a climb; on phones the panel makes room for the map. */
  function focusClimb(climb: Climb) {
    if (!route) return;
    const parts = trackSlice(
      indexTrack(route.segments),
      climb.start,
      climb.end,
    );
    if (!parts.length) return;
    deps.focus(parts.flat());
  }

  details.addEventListener('toggle', () => {
    if (details.open) {
      clearTimeout(settle);
      void load();
    } else {
      // The Grade coloring may still be waiting for this profile.
      if (!needed()) {
        clearTimeout(settle);
        cancelWait();
      }
      cursorLayer.clearLayers();
      climbLayer.clearLayers();
      extremesLayer.clearLayers();
    }
  });
  retry.onclick = () => void load();

  return {
    /** A new route resets the profile; an open row loads it again. */
    setRoute(next: Route | null) {
      if (next === route) return render();
      controller?.abort();
      route = next;
      profile = null;
      selected = -1;
      message('');
      cursorLayer.clearLayers();
      climbLayer.clearLayers();
      extremesLayer.clearLayers();
      chart.replaceChildren();
      stats.replaceChildren();
      cancelWait();
      retried = false;
      // While the route keeps changing (editing points), wait for it to
      // settle so intermediate routes do not spend the Open-Meteo budget.
      clearTimeout(settle);
      deps.onProfile?.();
      if (route && needed()) {
        // Recorded elevations need no request: show them at once.
        if (deps.recorded(route)) void load();
        else {
          message('Loading elevation…');
          settle = setTimeout(() => void load(), SETTLE_MS);
        }
      }
    },
    refresh: () => render(),
    /** Elevation of one map point, from the point menu. */
    queryPoint(coord: Coord) {
      cancelPointWait();
      // Another place is another answer, the same words included.
      pointLive.clear();
      popup.show(coord);
      void askPoint(coord, true);
    },
    /** Closes the point elevation popup; true when it was open. */
    closePoint(): boolean {
      if (!pointOpen()) return false;
      popup.close();
      return true;
    },
    /** The smoothed profile of the current route and its source, when loaded. */
    profile() {
      const levelled = shown();
      if (!levelled) return null;
      const source: ElevationSource = fromService ? 'terrain' : 'recorded';
      return { profile: levelled, source };
    },
    /**
     * Why the route on screen has no profile to show: it loads, waits, failed
     * or has no data. Null when it has one, or none was asked for.
     */
    status(): LegendStatus | null {
      if (!route || !line.text) return null;
      const { text, error, counting } = line;
      return {
        // Its button says the rest.
        text: error ? text.replace(/ Try again\.$/, '') : text,
        counting,
        // Elevation's own line says it, while it shows.
        saidElsewhere: status.checkVisibility(),
        ...(error && { retry: () => void load() }),
      };
    },
    /** The profile of the current route is being asked for. */
    loading: () =>
      !!route &&
      !profile &&
      status.textContent !== '' &&
      !status.classList.contains('error'),
    /** A user of the profile was turned on: load it now if still missing. */
    want() {
      if (route && !profile && needed()) {
        clearTimeout(settle);
        void load();
      }
    },
  };
}
