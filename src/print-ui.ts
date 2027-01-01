import { notify } from './snackbar';
import markUrl from './brand/icon.svg?url';
import wordmarkUrl from './brand/wordmark.svg?url';
import { detectClimbs } from './climbs';
import { highways, type Coord, type Route, type State } from './core';
import { departureOf } from './departure';
import { missingDirections } from './directions';
import { byId as $, SVG_NS, text } from './dom';
import {
  elevationStats,
  type ElevationSource,
  type ProfilePoint,
} from './elevation';
import { ended, labelled, listed, space, t } from './i18n';
import { icon, iconControl, type IconName } from './icons';
import { ATTENTION_KINDS, type AttentionKind, type Stretch } from './attention';
import {
  maneuverIcon,
  maneuverPositions,
  maneuverText,
  shortRoadName,
  stepToward,
  towardText,
} from './maneuvers';
import {
  A4_MM,
  bookletSides,
  chunk,
  grayMap,
  PAGE_SIZE,
  POCKET_PAGES,
  POCKET_SLOTS,
  ROWS,
  linePath,
  pageMm,
  profilePaths,
  separateMarks,
  sideTurn,
  type PageSize,
  type PrintFormat,
  type PrintMap,
} from './print';
import {
  shareClimbs,
  weatherSummary,
  type PrintedWeather,
  type ShareWeather,
} from './share-data';
import { imagePdf, type PdfImage } from './pdf';
import { iconImage, paintPage } from './print-paint';
import { exportFile, PDF_DOWNLOAD, PDF_TYPES } from './share-file';
import { track } from './analytics';
import { canvasBlob } from './canvas-blob';
import { mapShot, type MapShot } from './share-map';
import { trackProjection } from './track-frame';
import { qrCode } from './qr';
import { daylightOf, sunTimes } from './daylight';
import { surfaceTotals, type SurfaceRange } from './surface';
import { shoulderLength, type ShoulderKind } from './shoulders';
import { kindShare, type KindRange } from './road-attributes';
import {
  crossingTotals,
  isStretch,
  type Crossing,
  type CrossingKind,
} from './crossings';
import { isImportedRoute } from './track-legs';
import { legPositions } from './track-position';
import { speedFromKmh, travelTimeSeconds } from './travel-time';
import { distanceUnits, temperatureUnits } from './unit-preferences';
import {
  distanceLabel,
  durationLabel,
  elevationLabel,
  stepDistanceLabel,
  temperatureLabel,
  withUnit,
  unitName,
} from './units';
import { extent } from './arrays';

/**
 * The printed route (#25): Print route in the Export menu opens a sheet
 * that chooses the format (an A4 sheet folded into an A5 booklet, or the
 * 8-page pocket book on one A4 sheet), the map (gray, the track alone or
 * color) and the parts (the summary, always; turn by turn; the weather on
 * the way). Every sheet is laid out in portrait with its spread turned a
 * quarter, so browsers that ignore a landscape page size print it alike.
 * The pages are built in `#print-document` from what the page already has
 * (the steps, the profile Elevation loaded, the cards Weather shows) and the
 * browser prints them; the only requests are the map tiles of the printed
 * maps' views (none for Line) and, for an imported track, the directions,
 * on the same explicit choice as the Itinerary. Nothing is kept.
 */

const CREDIT = '© OpenStreetMap © OpenMapTiles';
const WEATHER_CREDIT = 'Weather data by Open-Meteo';
const ELEVATION_CREDIT = 'Elevation data: Copernicus DEM GLO-90 via Open-Meteo';
const SITE_HOST = new URL(import.meta.env.SITE_URL).host;
/** CSS pixels per millimeter at 96 dpi. */
const PX_PER_MM = 96 / 25.4;
/** Printed maps are drawn at twice their CSS size, for print resolution. */
const MAP_SCALE = 2;
/** Route points listed on a summary page at most. */
const POINT_ROWS: Record<PageSize, number> = { half: 10, eighth: 6 };
/** Page margins, millimeters. */
const MARGIN: Record<PageSize, number> = { half: 10, eighth: 5 };
/** Room under which a page's notes lines are left out, millimeters. */
const MIN_NOTES = 15;
/** The PDF's resolution: 200 dpi, in pixels per millimeter. */
const PRINT_PX_PER_MM = 200 / 25.4;
/** JPEG quality of the PDF's sheets. */
const JPEG_QUALITY = 0.88;
/** Thumbnails of the sheet's preview, CSS pixels wide. */
const THUMB_WIDTH = 84;

/** A printed map waiting for its height. */
interface MapJob {
  box: HTMLElement;
  minMm: number;
  maxMm: number;
  /** Its height once measured, millimeters. */
  height: number;
  draw: (heightMm: number) => Promise<unknown>;
}

interface Options {
  format: PrintFormat;
  map: PrintMap;
  profile: boolean;
  attention: boolean;
  steps: boolean;
  weather: boolean;
}

/** One printed Attention row: where a stretch starts, what and how long. */
interface AttentionRow {
  at: string;
  icon: IconName;
  label: string;
  length: string;
  time: string;
}

/** One printed turn-by-turn row. */
interface StepRow {
  at: string;
  icon: ReturnType<typeof maneuverIcon>;
  instruction: string;
  road: string;
  then: string;
  time: string;
  point: boolean;
}

/** A new element with a class and children. */
function node(
  tag: string,
  className: string,
  ...children: (Node | string)[]
): HTMLElement {
  const e = document.createElement(tag);
  e.className = className;
  e.append(...children);
  return e;
}

export function setupPrint(deps: {
  state: () => State;
  route: () => Route | null;
  /** The device's average speed, km/h. */
  speedKmh: () => number;
  weather: () => PrintedWeather[] | null;
  samples: () => ShareWeather[] | null;
  profile: () => { profile: ProfilePoint[]; source: ElevationSource } | null;
  title: () => string;
  /** A point's name as the list shows it, translated. */
  pointName: (index: number) => string;
  /** The surface along the route, when the Surface coloring loaded it. */
  surface: () => SurfaceRange[] | null;
  /** The crossings along the route, when the Crossings coloring loaded them. */
  crossings: () => Crossing[] | null;
  /** The shoulders along the route (#50), when the road attributes are loaded. */
  shoulders: () => KindRange<ShoulderKind>[] | null;
  /**
   * The Attention stretches (#43) the page already has, as the panel's row
   * and the coloring show them, and whether grades and surface are loaded.
   */
  attention: () => {
    stretches: Record<AttentionKind, Stretch[]>;
    grades: boolean;
    surface: boolean;
  } | null;
  /** The route's link, brought up to date, or null when too long to share. */
  link: () => string | null;
  /** Gets an imported track's turn directions, as the Itinerary does. */
  addDirections: (route: Route) => Promise<void>;
  fileName: (extension: 'pdf') => string;
  locale: () => string;
}) {
  const sheet = $<HTMLDialogElement>('print-dialog'),
    doc = $('print-document'),
    preview = $('print-preview'),
    busy = $('print-status'),
    shareButton = $<HTMLButtonElement>('print-share'),
    downloadButton = $<HTMLButtonElement>('print-download');
  iconControl($('print-close'), 'close', 'Close', true);
  const check = (id: string) => $<HTMLInputElement>(`print-${id}`);
  const choice = (name: string) =>
    document.querySelector<HTMLInputElement>(
      `input[name="print-${name}"]:checked`,
    )?.value;
  let version = 0,
    pdf: Blob | null = null,
    /** Whether every map of the PDF came whole. */
    whole = true,
    urls: string[] = [],
    shots = new Map<string, Promise<MapShot>>();

  const options = (): Options => ({
    format: (choice('format') as PrintFormat) ?? 'booklet',
    map: (choice('map') as PrintMap) ?? 'gray',
    profile: check('profile').checked && !check('profile').disabled,
    attention: check('attention').checked && !check('attention').disabled,
    steps: check('steps').checked && !check('steps').disabled,
    weather: check('weather').checked && !check('weather').disabled,
  });

  const locale = () => deps.locale();
  const units = () => distanceUnits();
  const clock = (time: number) =>
    new Date(time).toLocaleTimeString(locale(), {
      hour: '2-digit',
      minute: '2-digit',
    });
  const departure = () => {
    const value = departureOf(deps.state());
    const time = value ? Date.parse(value) : NaN;
    return Number.isFinite(time) ? time : null;
  };
  /** Passage time at a distance along the route, at the device's speed. */
  const passage = (meters: number) => {
    const start = departure();
    return start === null
      ? ''
      : clock(start + travelTimeSeconds(meters, deps.speedKmh()) * 1000);
  };

  /** A distance along the route as the step rows show it, km or mi. */
  const along = (meters: number) =>
    (meters / (units() === 'imperial' ? 1609.344 : 1000)).toLocaleString(
      locale(),
      { minimumFractionDigits: 1, maximumFractionDigits: 1 },
    );

  /** Turn-by-turn rows, as the Itinerary lists the steps. */
  function stepRows(route: Route): StepRow[] {
    const positions = maneuverPositions(route, !isImportedRoute(route));
    const rows: StepRow[] = [];
    route.steps.forEach((s, n) => {
      if (s.distance <= 0) return;
      const at = positions[n];
      const road = t(s.name);
      const toward = stepToward(s);
      const sign = [s.branch ?? '', toward ? t(towardText(toward)) : '']
        .filter(Boolean)
        .join(' ');
      const shortRoad =
        s.ref && s.name === 'Unnamed road' ? s.ref : shortRoadName(road);
      const nameless = s.name === 'Unnamed road' && !s.ref;
      const instruction = maneuverText(s);
      rows.push({
        at: at === null ? '' : along(at),
        icon: maneuverIcon(s),
        instruction: instruction ? t(instruction) : '',
        road: nameless ? sign : listed([shortRoad, sign].filter(Boolean)),
        then: stepDistanceLabel(s.distance, units(), locale()),
        time: at === null ? '' : passage(at),
        point: s.kind === 'depart' || s.kind === 'arrive',
      });
    });
    return rows;
  }

  /**
   * The Attention stretches in route order, each kind on its own row (a
   * steep road in the dark is on two), from the data already loaded.
   */
  function attentionRows(): AttentionRow[] {
    const found = deps.attention();
    if (!found) return [];
    return ATTENTION_KINDS.flatMap(({ kind, label, icon }) =>
      found.stretches[kind].map((r) => ({ r, label, icon })),
    )
      .sort((a, b) => a.r.from - b.r.from)
      .map(({ r, label, icon }) => ({
        at: along(r.from),
        icon,
        label,
        length: distanceLabel(r.to - r.from, units(), locale()),
        time: passage(r.from),
      }));
  }

  /** Whether the route has turn directions, or can get them on Print. */
  function stepsAvailable(route: Route) {
    return stepRows(route).length > 0 || !!missingDirections(route);
  }

  function available() {
    const route = deps.route();
    const offer = (id: string, ready: boolean) => {
      const box = check(id);
      if (box.disabled === !ready) return;
      box.disabled = !ready;
      box.checked = ready;
    };
    const steps = !!route && stepsAvailable(route);
    offer('steps', steps);
    const count = route ? stepRows(route).length : 0;
    $('print-steps-hint').textContent = !steps
      ? 'Directions are not available for this route'
      : count
        ? `${count} instructions`
        : 'Loads the directions, as the Itinerary does';
    // Attention lists what is loaded; grades and surface come from the
    // panel's row or the coloring, never from printing.
    const found = deps.attention();
    const loaded = !!found?.grades && !!found.surface;
    const stretches = attentionRows().length;
    offer('attention', stretches > 0);
    $('print-attention-hint').textContent = stretches
      ? loaded
        ? `${stretches} ${stretches === 1 ? 'stretch' : 'stretches'}`
        : `${stretches} ${stretches === 1 ? 'stretch' : 'stretches'}; grades and surface once loaded`
      : loaded
        ? 'No steep, unpaved or dark stretch on this route.'
        : 'Tap Attention in the panel to include it';
    $('print-loaded-hint').hidden = !!deps.surface();
    const profile = (deps.profile()?.profile.length ?? 0) > 1;
    offer('profile', profile);
    $('print-profile-hint').textContent = profile
      ? ''
      : 'Open Elevation to include it';
    const weather = !!deps.weather()?.length;
    offer('weather', weather);
    $('print-weather-hint').textContent = weather
      ? ''
      : 'Open Weather with a departure to include it';
    const o = options();
    $('print-format-hint').textContent =
      o.format === 'booklet'
        ? 'Both sides, folded in half.'
        : 'Front only: fold, cut the middle, fold into a book.';
  }

  /* Pieces shared by the pages. */

  function brandHead(size: PageSize, right: string) {
    const mark = document.createElement('img');
    mark.src = markUrl;
    mark.alt = '';
    mark.className = 'print-mark';
    const logo = node('span', 'print-logo', mark);
    if (size !== 'eighth') {
      const word = document.createElement('img');
      word.src = wordmarkUrl;
      word.alt = 'Nautavo';
      word.className = 'print-wordmark';
      logo.append(word);
    }
    return node('div', 'print-head', logo, text('span', right, 'print-muted'));
  }

  function routeHead(size: PageSize) {
    const route = deps.route()!;
    return node(
      'div',
      'print-head',
      text('strong', deps.title(), 'print-head-title'),
      text(
        'span',
        size === 'eighth'
          ? distanceLabel(route.distance, units(), locale())
          : `${distanceLabel(route.distance, units(), locale())}${
              departure() === null ? '' : ` · ${clock(departure()!)}`
            }`,
        'print-muted',
      ),
    );
  }

  /** The date line: the departure's day and time, or nothing. */
  function dateLine(): string {
    const start = departure();
    if (start === null) return '';
    const day = new Date(start).toLocaleDateString(locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return listed([
      `${day.charAt(0).toLocaleUpperCase(locale())}${day.slice(1)}`,
      clock(start),
    ]);
  }

  function stats(size: PageSize) {
    const route = deps.route()!;
    const loaded = deps.profile();
    const climb = loaded && elevationStats(loaded.profile, loaded.source);
    const speed = speedFromKmh(deps.speedKmh(), units()).toLocaleString(
      locale(),
      { maximumFractionDigits: 1 },
    );
    const duration = travelTimeSeconds(route.distance, deps.speedKmh());
    const start = departure();
    const cards: [string, string, string][] = [
      [
        'Distance',
        distanceLabel(route.distance, units(), locale()),
        `${deps.state().points.length} points`,
      ],
      [
        'Time',
        t(durationLabel(duration)),
        `at ${withUnit(speed, units() === 'imperial' ? 'mph' : 'km/h')}`,
      ],
    ];
    if (start !== null)
      cards.push(['Arrival', clock(start + duration * 1000), '']);
    if (climb)
      cards.push([
        'Ascent',
        elevationLabel(climb.ascent, units(), locale()),
        `${t('descent')} ${elevationLabel(climb.descent, units(), locale())}`,
      ]);
    // A pocket page lists them one per line; a booklet page in equal cards.
    if (size === 'eighth') {
      const list = node('dl', 'print-stat-list');
      for (const [label, value] of cards)
        list.append(
          node(
            'div',
            'print-row-split',
            text('dt', label, 'print-muted'),
            text('dd', value),
          ),
        );
      return list;
    }
    const grid = node('div', `print-stats print-stats-${cards.length}`);
    for (const [label, value, note] of cards)
      grid.append(
        node(
          'div',
          'print-stat',
          text('span', label, 'print-muted'),
          text('strong', value),
          text('span', note, 'print-muted'),
        ),
      );
    return grid;
  }

  /**
   * A map box: the base map (unless Line) with the track and marks over it.
   * It is drawn once the pages are laid out, as tall as its page leaves
   * room for, between `minMm` and `maxMm` (`build`).
   */
  function mapBox(
    o: Options,
    widthMm: number,
    minMm: number,
    maxMm: number,
    marks: 'points' | 'weather',
  ) {
    const box = node('figure', 'print-map');
    box.style.height = `${minMm}mm`;
    jobs?.push({
      box,
      minMm,
      maxMm,
      height: minMm,
      draw: (heightMm) => drawMap(box, o, widthMm, heightMm, marks),
    });
    return box;
  }

  /** Draws a map box `heightMm` tall. */
  function drawMap(
    box: HTMLElement,
    o: Options,
    widthMm: number,
    heightMm: number,
    marks: 'points' | 'weather',
  ): Promise<unknown> {
    const route = deps.route()!;
    box.style.height = `${heightMm}mm`;
    const coords = route.segments.flat();
    const w = Math.round(widthMm * PX_PER_MM * MAP_SCALE),
      h = Math.round(heightMm * PX_PER_MM * MAP_SCALE);
    const pad = { top: 22, side: 22, bottom: 22 };
    const { view, project } = trackProjection(coords, w, h, MAP_SCALE, pad);
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('class', 'print-map-marks');
    svg.setAttribute('aria-hidden', 'true');
    const line = (d: string, cls: string) => {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', cls);
      svg.append(path);
    };
    const d = route.segments
      .map(
        (segment) =>
          `M${segment
            .map((c) =>
              project(c)
                .map((v) => v.toFixed(1))
                .join(' '),
            )
            .join('L')}`,
      )
      .join('');
    line(d, 'print-track-casing');
    line(d, 'print-track');
    const disc = ([x, y]: [number, number], label: string, cls: string) => {
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      g.setAttribute('class', cls);
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('r', '22');
      const label_ = document.createElementNS(SVG_NS, 'text');
      label_.setAttribute('y', '9');
      label_.textContent = label;
      g.append(circle, label_);
      svg.append(g);
      return g;
    };
    // Numbered marks moved off a crowded place keep a thin line to it; a
    // weather mark leaves room for its wind arrow.
    const items =
      marks === 'points'
        ? deps
            .state()
            .points.flatMap((p, i) =>
              p.coord
                ? [{ at: project(p.coord), label: String(i + 1), flow: null }]
                : [],
            )
        : (deps.weather() ?? []).map((card, i) => ({
            at: project(card.coord),
            label: letter(i),
            flow: card.flow === null ? null : { ...card },
          }));
    // Leader lines go under every mark.
    const leaders = document.createElementNS(SVG_NS, 'g');
    svg.append(leaders);
    const spacing = marks === 'points' ? 54 : 104;
    // The track, every few pixels, for moved marks to stay off it.
    const track: [number, number][] = [];
    for (const segment of route.segments) {
      let last: [number, number] | null = null;
      for (const c of segment) {
        const p = project(c);
        if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= 8) {
          track.push(p);
          last = p;
        }
      }
    }
    separateMarks(
      items.map((item) => item.at),
      spacing,
      w,
      h,
      track,
    ).forEach(([x, y], i) => {
      const [px, py] = items[i].at;
      if (x !== px || y !== py) {
        const leader = document.createElementNS(SVG_NS, 'path');
        leader.setAttribute(
          'd',
          `M${px.toFixed(1)} ${py.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`,
        );
        leader.setAttribute('class', 'print-leader');
        leaders.append(leader);
        const dot = document.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('cx', px.toFixed(1));
        dot.setAttribute('cy', py.toFixed(1));
        dot.setAttribute('r', '5');
        dot.setAttribute('class', 'print-leader-dot');
        leaders.append(dot);
      }
      const g = disc(
        [x, y],
        items[i].label,
        marks === 'points' ? 'print-point' : 'print-weather-mark',
      );
      const card = items[i].flow;
      if (!card || card.flow === null) return;
      const arrow = document.createElementNS(SVG_NS, 'path');
      // Drawn pointing up, then turned toward where the wind blows.
      arrow.setAttribute('d', 'M0 -26V-50M-10 -40L0 -50L10 -40');
      arrow.setAttribute('transform', `rotate(${card.flow})`);
      arrow.setAttribute('class', `print-wind print-wind-${card.strength}`);
      g.append(arrow);
    });
    if (o.map !== 'line') {
      const image = document.createElement('img');
      image.alt = '';
      image.className = 'print-map-base';
      box.append(image);
      const key = [w, h, coords.length, coords[0], coords.at(-1)].join();
      let shot = shots.get(key);
      if (!shot) {
        shot = mapShot(coords, w, h, MAP_SCALE, pad);
        shots.set(key, shot);
      }
      box.append(svg, text('span', CREDIT, 'print-credit'));
      const mine = version;
      const incomplete = () => {
        if (mine === version) whole = false;
      };
      return shot.then(async (found) => {
        if (!found.whole) incomplete();
        // Offline: the route alone, over the plain background.
        if (!found.image) return image.remove();
        let canvas = found.image;
        if (o.map === 'gray') {
          const copy = document.createElement('canvas');
          copy.width = canvas.width;
          copy.height = canvas.height;
          const ctx = copy.getContext('2d')!;
          ctx.drawImage(canvas, 0, 0);
          const pixels = ctx.getImageData(0, 0, copy.width, copy.height);
          grayMap(pixels.data);
          ctx.putImageData(pixels, 0, 0);
          canvas = copy;
        }
        const blob = canvasBlob(canvas, 'image/png');
        if (!blob) {
          incomplete();
          return image.remove();
        }
        const url = URL.createObjectURL(blob);
        urls.push(url);
        await new Promise((resolve) => {
          image.onload = image.onerror = resolve;
          image.src = url;
        });
      });
    }
    // Web Mercator: meters per image pixel at the map's middle.
    const metersPerPx =
      (Math.cos((coords[0][0] * Math.PI) / 180) * 2 * Math.PI * 6_378_137) /
      (512 * 2 ** view.zoom * MAP_SCALE);
    box.append(svg, northAndScale(metersPerPx, w));
    return Promise.resolve();
  }

  /** North and a scale bar, for the track drawn without a base map. */
  function northAndScale(metersPerPx: number, width: number) {
    const corner = node('span', 'print-north-scale');
    const north = icon('up');
    north.classList.add('print-north');
    corner.append(north, text('span', 'N', 'print-north-letter'));
    // A round distance about a fifth of the map's width.
    const step = niceDistance((width / 5) * metersPerPx);
    const bar = node('span', 'print-scale');
    bar.style.width = `${((step / metersPerPx / width) * 100).toFixed(1)}%`;
    corner.append(bar, text('span', distanceLabel(step, units(), locale())));
    return corner;
  }

  /** The elevation profile with its climbs, or null without a profile. */
  function profileFigure(size: PageSize) {
    const loaded = deps.profile();
    const route = deps.route()!;
    if (!loaded || loaded.profile.length < 2) return null;
    const climb = elevationStats(loaded.profile, loaded.source);
    const W = 1000,
      H = size === 'eighth' ? 260 : 200;
    const points = loaded.profile;
    const total = points.at(-1)!.at || route.distance;
    const [low, high] = extent(points.map((p) => p.ele));
    const span = Math.max(high - low, 20);
    const x = (d: number) => (d / total) * W;
    const y = (e: number) => H - 14 - ((e - low) / span) * (H - 60);
    const { line, area } = profilePaths(points, x, y, H);
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('class', 'print-profile');
    svg.setAttribute('aria-hidden', 'true');
    const add = (d: string, cls: string) => {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', cls);
      svg.append(p);
    };
    add(area, 'print-profile-area');
    add(line, 'print-profile-line');
    const climbs = shareClimbs(detectClimbs(points, loaded.source));
    const labels = node('div', 'print-climbs');
    climbs.forEach((c, i) => {
      // By the climb's own samples: at a GPX break the next segment's first
      // sample has the summit's distance (#448).
      const part = points.slice(c.startIndex, c.endIndex + 1);
      if (part.length > 1) add(linePath(part, x, y), 'print-profile-climb');
      labels.append(
        text(
          'span',
          labelled(
            `${t('Climb')} ${i + 1}`,
            listed([
              distanceLabel(c.length, units(), locale()),
              `${Math.round(c.grade).toLocaleString(locale())}%`,
            ]),
          ),
        ),
      );
    });
    const figure = node(
      'figure',
      'print-profile-figure',
      node(
        'figcaption',
        'print-row-split',
        text('strong', 'Elevation profile'),
        text(
          'span',
          climb
            ? `${elevationLabel(climb.min, units(), locale())}–${elevationLabel(climb.max, units(), locale())}`
            : '',
          'print-muted',
        ),
      ),
      svg,
      node(
        'div',
        'print-row-split print-muted',
        text('span', distanceLabel(0, units(), locale())),
        text('span', distanceLabel(total, units(), locale())),
      ),
    );
    if (climbs.length) figure.append(labels);
    return figure;
  }

  function pointsTable(size: PageSize) {
    const route = deps.route()!;
    const points = deps.state().points;
    const at = legPositions(
      route.segments,
      points.map((p) => p.coord).filter((c): c is Coord => !!c),
    );
    const table = node('table', 'print-table print-points');
    const head = node('tr', '');
    for (const label of [
      'Point',
      'Distance',
      ...(departure() === null ? [] : ['Passage']),
    ])
      head.append(text('th', label));
    table.append(node('thead', '', head));
    const body = node('tbody', '');
    const max = POINT_ROWS[size];
    const shown = points.length > max ? points.slice(0, max - 1) : points;
    shown.forEach((_, i) => {
      const meters = at[i];
      const row = node(
        'tr',
        '',
        text('td', `${i + 1}. ${deps.pointName(i)}`),
        text(
          'td',
          meters == null ? '' : distanceLabel(meters, units(), locale()),
          'print-number',
        ),
      );
      if (departure() !== null)
        row.append(
          text('td', meters == null ? '' : passage(meters), 'print-number'),
        );
      body.append(row);
    });
    if (shown.length < points.length) {
      const more = node(
        'tr',
        '',
        text('td', `+${points.length - shown.length}`),
      );
      body.append(more);
    }
    table.append(body);
    return node('section', 'print-block', text('h2', 'Route points'), table);
  }

  /** "On the way": the weather in a line and the main roads. */
  function onTheWay() {
    const route = deps.route()!;
    const lines: string[] = [];
    const samples = deps.samples();
    if (samples?.length) {
      const parts = weatherSummary(
        samples,
        (c) => temperatureLabel(c, temperatureUnits(), locale()),
        clock,
      ).map(t);
      const sentence = listed(parts);
      lines.push(
        ended(
          `${sentence.charAt(0).toLocaleUpperCase(locale())}${sentence.slice(1)}`,
        ),
      );
    }
    // The sun on the departure's day at the start, and the dark on the way.
    const start = departure();
    const from = route.segments.find((segment) => segment.length)?.[0];
    if (start !== null && from) {
      const sun = sunTimes(start, from);
      if (sun.sunrise !== null && sun.sunset !== null)
        lines.push(
          ended(
            listed([
              `${t('Sunrise')} ${clock(sun.sunrise)}`,
              `${t('sunset')} ${clock(sun.sunset)}`,
            ]),
          ),
        );
      const dark = daylightOf(route, start, deps.speedKmh()).nightDistance;
      if (dark > 0)
        lines.push(
          ended(t(`${distanceLabel(dark, units(), locale())} in the dark`)),
        );
    }
    // The surface, when the Surface coloring has loaded it.
    const surface = deps.surface();
    if (surface?.length) {
      const parts = surfaceTotals(surface).map(
        (k) =>
          `${t(k.label).toLocaleLowerCase(locale())} ${kindShare(surface, k.kind)}`,
      );
      lines.push(labelled(t('Surface'), ended(listed(parts))));
    }
    // The crossings, when the Crossings coloring has loaded them.
    const found = deps.crossings();
    if (found?.length) {
      const parts = crossingTotals(found).map(({ kind, count, length }) => {
        const [one, many] = CROSSING_WORDS[kind];
        const words = counted(`${count}`, count === 1 ? one : many);
        return isStretch(kind)
          ? `${words} (${distanceLabel(length, units(), locale())})`
          : words;
      });
      lines.push(labelled(t('Crossings'), ended(listed(parts))));
    }
    // The mapped shoulders, when the road attributes are loaded and some are.
    const shoulders = deps.shoulders();
    const shoulder = shoulders ? shoulderLength(shoulders) : 0;
    if (shoulders && shoulder > 0)
      lines.push(
        t(
          `Shoulder: ${kindShare(shoulders, 'shoulder')} of the route (${distanceLabel(shoulder, units(), locale())}); the rest not mapped.`,
        ),
      );
    const roads = highways(route.steps);
    if (roads.length) lines.push(labelled(t('Roads'), ended(listed(roads))));
    if (!lines.length) return null;
    return node(
      'section',
      'print-block',
      text('h2', 'On the way'),
      ...lines.map((l) => text('p', l)),
    );
  }

  function footer(notes: string[], page: number, pages: number) {
    return node(
      'div',
      'print-foot',
      text('span', notes.map(t).join(space())),
      text('span', `${page} / ${pages}`, 'print-page-number'),
    );
  }

  /** The notes a page's footer carries: what the numbers assume, the credits. */
  function notes(
    o: Options,
    parts: ('map' | 'weather' | 'profile' | 'time')[],
  ) {
    const speed = speedFromKmh(deps.speedKmh(), units()).toLocaleString(
      locale(),
      { maximumFractionDigits: 1 },
    );
    const out: string[] = [];
    if (parts.includes('time'))
      out.push(
        ended(
          listed([
            `${t('Times at the average speed of')}${space()}${withUnit(speed, units() === 'imperial' ? 'mph' : 'km/h')}`,
            t('no stops'),
          ]),
        ),
      );
    if (parts.includes('map') && o.map !== 'line') out.push(ended(CREDIT));
    if (parts.includes('weather')) out.push(ended(t(WEATHER_CREDIT)));
    if (parts.includes('profile') && deps.profile()?.source === 'terrain')
      out.push(ended(t(ELEVATION_CREDIT)));
    return out;
  }

  /** Attention rows, laid out as the turn-by-turn rows. */
  function attentionTable(rows: AttentionRow[], size: PageSize) {
    const table = node('table', 'print-table print-steps');
    const head = node('tr', '');
    const withTime = departure() !== null && size !== 'eighth';
    for (const label of [
      size === 'eighth' ? '' : unitName(units() === 'imperial' ? 'mi' : 'km'),
      '',
      'Stretch',
      ...(withTime ? ['Time'] : []),
    ])
      head.append(text('th', label));
    table.append(node('thead', '', head));
    const body = node('tbody', '');
    for (const r of rows) {
      const row = node(
        'tr',
        'print-row',
        text('td', r.at, 'print-number'),
        node('td', 'print-step-icon', icon(r.icon)),
        node(
          'td',
          'print-step-text',
          text('span', r.label, 'print-step-instruction'),
          text('span', r.length, 'print-step-road'),
        ),
      );
      if (withTime) row.append(text('td', r.time, 'print-number'));
      body.append(row);
    }
    table.append(body);
    return table;
  }

  function stepTable(rows: StepRow[], size: PageSize) {
    const table = node('table', 'print-table print-steps');
    const head = node('tr', '');
    const withTime = departure() !== null && size !== 'eighth';
    for (const label of [
      size === 'eighth' ? '' : unitName(units() === 'imperial' ? 'mi' : 'km'),
      '',
      'Instruction',
      ...(size === 'eighth' ? [] : ['Then']),
      ...(withTime ? ['Time'] : []),
    ])
      head.append(text('th', label));
    table.append(node('thead', '', head));
    const body = node('tbody', '');
    for (const r of rows) {
      const arrow = node('td', 'print-step-icon');
      if (r.icon) {
        const svg = icon(r.icon.name);
        svg.classList.add('maneuver-icon');
        if (r.icon.mirror) svg.classList.add('mirror');
        arrow.append(svg);
      }
      const row = node(
        'tr',
        r.point ? 'print-row print-row-point' : 'print-row',
        text('td', r.at, 'print-number'),
        arrow,
        node(
          'td',
          'print-step-text',
          text('span', r.instruction, 'print-step-instruction'),
          text('span', r.road, 'print-step-road'),
        ),
      );
      if (size !== 'eighth') row.append(text('td', r.then, 'print-number'));
      if (withTime) row.append(text('td', r.time, 'print-number'));
      body.append(row);
    }
    table.append(body);
    return table;
  }

  function weatherRows(cards: PrintedWeather[], offset: number) {
    const list = node('ol', 'print-weather-list');
    cards.forEach((card, i) => {
      list.append(
        node(
          'li',
          'print-row print-weather-row',
          text('strong', letter(offset + i), 'print-weather-letter'),
          node(
            'span',
            'print-weather-text',
            node(
              'span',
              'print-weather-line',
              text('strong', card.when),
              ' ',
              text('span', card.place, 'print-muted'),
            ),
            text(
              'span',
              [card.sky, card.temperature, card.rain].join(' · '),
              'print-weather-line',
            ),
            text(
              'span',
              [
                card.from ? listed([card.wind, t(card.from)]) : card.wind,
                card.uv,
                ...card.alerts,
              ]
                .filter(Boolean)
                .join(' · '),
              'print-weather-line',
            ),
          ),
        ),
      );
    });
    return list;
  }

  /* The pages, as logical pages of their size. */

  type Page = { body: HTMLElement[]; notes: string[]; head: 'brand' | 'route' };

  function summaryPages(o: Options, size: PageSize): Page[] {
    const [w] = pageMm(o.format);
    const inner = w - 2 * MARGIN[size];
    const date = dateLine();
    const intro = node(
      'div',
      'print-intro',
      text('h1', deps.title(), 'print-title'),
      ...(date ? [text('p', date)] : []),
    );
    const profile = o.profile ? profileFigure(size) : null;
    const way = onTheWay();
    const usesTime = departure() !== null;
    // The cover: the title, the map as large as the page allows and the
    // numbers; then the profile, the points and the way, with notes below.
    return [
      {
        head: 'brand',
        body: [
          intro,
          mapBox(o, inner, size === 'half' ? 60 : 30, 200, 'points'),
          stats(size),
        ],
        notes: notes(o, ['map']),
      },
      {
        head: 'route',
        body: [
          ...(profile ? [profile] : []),
          pointsTable(size),
          ...(way && size === 'half' ? [way] : []),
          fill(),
        ],
        notes: notes(o, ['profile', ...(usesTime ? (['time'] as const) : [])]),
      },
    ];
  }

  /** The Attention part: its stretches, with what was not loaded noted. */
  function attentionPages(rows: AttentionRow[], size: PageSize): Page[] {
    const found = deps.attention();
    const missing =
      !found?.grades && !found?.surface
        ? 'Grades and surface not loaded.'
        : !found?.grades
          ? 'Grades not loaded.'
          : !found.surface
            ? 'Surface not loaded.'
            : null;
    const parts = chunk(rows, ROWS[size].steps);
    return parts.map((part, i) => ({
      head: 'route',
      body: [
        ...(i === 0 ? [text('h1', 'Attention', 'print-part-title')] : []),
        attentionTable(part, size),
        ...(i === parts.length - 1 ? [fill()] : []),
      ],
      notes: i === 0 && missing ? [missing] : [],
    }));
  }

  function stepPages(rows: StepRow[], size: PageSize): Page[] {
    const parts = chunk(rows, ROWS[size].steps);
    return parts.map((part, i) => ({
      head: 'route',
      body: [
        ...(i === 0 ? [text('h1', 'Turn by turn', 'print-part-title')] : []),
        stepTable(part, size),
        ...(i === parts.length - 1 ? [fill()] : []),
      ],
      notes: i === 0 ? ['The directions follow traffic rules.'] : [],
    }));
  }

  function weatherPages(o: Options, size: PageSize): Page[] {
    const [w] = pageMm(o.format);
    const cards = deps.weather() ?? [];
    const rows = ROWS[size];
    const withMap = size === 'half';
    const parts = chunk(cards, rows.weatherFirst, rows.weather);
    let offset = 0;
    return parts.map((part, i) => {
      const body: HTMLElement[] = [];
      if (i === 0) {
        body.push(text('h1', 'Weather on the way', 'print-part-title'));
        if (withMap)
          body.push(
            mapBox(o, w - 2 * MARGIN[size], 50, 80, 'weather'),
            text(
              'p',
              'Arrows: where the wind blows, thicker when stronger.',
              'print-muted print-legend',
            ),
          );
      }
      body.push(weatherRows(part, offset));
      if (i === parts.length - 1) body.push(fill());
      offset += part.length;
      return {
        head: 'route',
        body,
        notes:
          i === 0
            ? [
                'The forecast changes: check it again before leaving.',
                ...notes(o, [
                  'weather',
                  ...(withMap ? (['map'] as const) : []),
                ]),
              ]
            : [],
      };
    });
  }

  /** The route's link as a QR code, to open it on a phone, and the site. */
  function linkCode() {
    const link = deps.link();
    const grid = link ? qrCode(link) : null;
    const block = node('div', 'print-qr');
    if (grid) {
      const size = grid.length + 8;
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
      svg.setAttribute('class', 'print-qr-code');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('shape-rendering', 'crispEdges');
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute(
        'd',
        grid
          .flatMap((row, y) =>
            row.flatMap((dark, x) =>
              dark ? [`M${x + 4} ${y + 4}h1v1h-1z`] : [],
            ),
          )
          .join(''),
      );
      svg.append(path);
      block.append(svg, text('span', 'Scan to open the route', 'print-muted'));
    }
    block.append(text('strong', SITE_HOST, 'print-site'));
    return block;
  }

  function notesPage(): Page {
    return {
      head: 'route',
      body: [
        text('h1', 'Notes', 'print-part-title'),
        node('div', 'print-lines'),
      ],
      notes: [],
    };
  }

  /**
   * Notes lines that take what a page leaves under its content, left out
   * when too little is left (`build`).
   */
  const fill = () =>
    node('div', 'print-fill', text('h2', 'Notes'), node('div', 'print-lines'));

  function backPage(o: Options): Page {
    // A pocket page is too small for notes under it: the back cover
    // carries all of them.
    const pocket = o.format === 'pocket';
    return {
      head: 'brand',
      body: [
        text('h1', 'Notes', 'print-part-title'),
        node('div', 'print-lines'),
        linkCode(),
      ],
      notes: [
        ...(pocket && o.steps ? ['The directions follow traffic rules.'] : []),
        ...(pocket && o.weather
          ? ['The forecast changes: check it again before leaving.']
          : []),
        ...notes(o, [
          'map',
          'profile',
          ...(o.weather ? (['weather'] as const) : []),
          ...(pocket && departure() !== null ? (['time'] as const) : []),
        ]),
      ],
    };
  }

  /** The maps of the pages being built, drawn once they are laid out. */
  let jobs: MapJob[] | null = null;

  /** The logical pages for the options, in reading order. */
  function pages(o: Options): Page[] {
    const route = deps.route()!;
    const size = PAGE_SIZE[o.format];
    const summary = summaryPages(o, size);
    const watch = o.attention ? attentionRows() : [];
    const attention = watch.length ? attentionPages(watch, size) : [];
    const steps = o.steps ? stepPages(stepRows(route), size) : [];
    const weather = o.weather ? weatherPages(o, size) : [];
    if (o.format === 'booklet') {
      const content = [...summary, ...attention, ...steps, ...weather];
      // The back cover ends the booklet; notes fill it to a multiple of 4.
      while ((content.length + 1) % 4) content.push(notesPage());
      return [...content, backPage(o)];
    }
    // Pocket: 8 pages; the cover and the points, then what fits, then the
    // back. What does not fit says so and points to the booklet.
    // The note goes under the page's rows, above its notes lines.
    const more = (page: Page, count: number, what: string) => {
      if (!page.body.some((e) => e.classList.contains('print-fill')))
        page.body.push(fill());
      page.body.splice(
        -1,
        0,
        text('p', counted(`+${count}`, what), 'print-muted print-more'),
      );
    };
    const room = POCKET_PAGES - summary.length - 1;
    // Attention is short and comes first: one page, the rest in the booklet.
    const shownAttention = attention.slice(0, 1);
    if (attention.length > 1)
      more(
        shownAttention[0],
        watch.length - ROWS[size].steps,
        'more stretches: print as Booklet',
      );
    const rest = weather.slice(0, 1);
    const cards = deps.weather()?.length ?? 0;
    if (weather.length > 1)
      more(rest[0], cards - ROWS[size].weather, 'more cards: print as Booklet');
    const shownSteps = steps.slice(
      0,
      Math.max(0, room - shownAttention.length - rest.length),
    );
    if (steps.length > shownSteps.length && shownSteps.length) {
      more(
        shownSteps.at(-1)!,
        stepRows(route).length - ROWS[size].steps * shownSteps.length,
        'more steps: print as Booklet',
      );
    }
    const content = [...summary, ...shownAttention, ...shownSteps, ...rest];
    while (content.length < POCKET_PAGES - 1) content.push(notesPage());
    return [...content, backPage(o)];
  }

  /** A logical page as an element of its size, with its head and footer. */
  function pageElement(page: Page, n: number, total: number, o: Options) {
    const size = PAGE_SIZE[o.format];
    const [w, h] = pageMm(o.format);
    const element = node(
      'section',
      `print-page print-page-${size}${o.map === 'color' ? ' print-color' : ''}`,
    );
    element.style.width = `${w}mm`;
    element.style.height = `${h}mm`;
    element.append(
      page.head === 'brand'
        ? brandHead(
            size,
            size === 'eighth'
              ? ''
              : `${t('Printed')} ${new Date().toLocaleDateString(locale())}`,
          )
        : routeHead(size),
      node('div', 'print-body', ...page.body),
      footer(size === 'eighth' && n < total ? [] : page.notes, n, total),
    );
    return element;
  }

  /**
   * The pages painted and laid on A4 sheets in print order, as JPEG images:
   * each sheet portrait with its landscape spread turned a quarter
   * (`sideTurn`), two pages a side for the booklet, eight on one side for
   * the pocket book with its folds and the cut marked.
   */
  async function sheetImages(
    elements: HTMLElement[],
    o: Options,
    mine: number,
  ): Promise<PdfImage[] | null> {
    const px = (mm: number) => Math.round(mm * PRINT_PX_PER_MM);
    const [w, h] = A4_MM;
    const [pw, ph] = pageMm(o.format);
    const painted: (HTMLCanvasElement | null)[] = [];
    for (const element of elements) {
      painted.push(await paintPage(element, PRINT_PX_PER_MM));
      if (mine !== version) return null;
    }
    const scissors =
      o.format === 'pocket' ? await iconImage(icon('scissors'), px(6)) : null;
    const sides =
      o.format === 'booklet' ? bookletSides(elements.length) : [POCKET_SLOTS];
    const images: PdfImage[] = [];
    for (const [side, slots] of sides.entries()) {
      const canvas = document.createElement('canvas');
      canvas.width = px(w);
      canvas.height = px(h);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // The spread, landscape, turned onto the portrait sheet.
      if (sideTurn(side) === 'cw') {
        ctx.translate(canvas.width, 0);
        ctx.rotate(Math.PI / 2);
      } else {
        ctx.translate(0, canvas.height);
        ctx.rotate(-Math.PI / 2);
      }
      slots.forEach((slot, i) => {
        const page = painted[slot];
        if (!page) return;
        const across = o.format === 'booklet' ? 2 : 4;
        const x = px((i % across) * pw),
          y = px(Math.floor(i / across) * ph);
        ctx.save();
        // The pocket book's top row prints upside down.
        if (o.format === 'pocket' && i < 4) {
          ctx.translate(x + px(pw), y + px(ph));
          ctx.rotate(Math.PI);
        } else ctx.translate(x, y);
        ctx.drawImage(page, 0, 0, px(pw), px(ph));
        ctx.restore();
      });
      if (o.format === 'pocket') {
        // Folds thin and light; the cut, along the middle between the
        // second and third pages, bold with scissors.
        const line = (
          x1: number,
          y1: number,
          x2: number,
          y2: number,
          width: number,
          color: string,
          dash: number,
        ) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = px(width);
          ctx.setLineDash([px(dash), px(dash)]);
          ctx.beginPath();
          ctx.moveTo(px(x1), px(y1));
          ctx.lineTo(px(x2), px(y2));
          ctx.stroke();
        };
        for (const x of [1, 2, 3])
          line(x * pw, 0, x * pw, w, 0.2, '#b8c2cb', 1);
        line(0, ph, h, ph, 0.2, '#b8c2cb', 1);
        line(pw, ph, 3 * pw, ph, 0.6, '#111', 2);
        if (scissors)
          ctx.drawImage(scissors, px(pw - 7), px(ph - 3), px(6), px(6));
      }
      const blob = canvasBlob(canvas, 'image/jpeg', JPEG_QUALITY);
      if (!blob || mine !== version) return null;
      images.push({
        jpeg: new Uint8Array(await blob.arrayBuffer()),
        width: canvas.width,
        height: canvas.height,
      });
    }
    return images;
  }

  /**
   * Builds the document for the options and makes its PDF; the latest
   * build wins.
   */
  async function build(): Promise<boolean> {
    const mine = ++version;
    const route = deps.route();
    if (!route) return false;
    pdf = null;
    whole = true;
    shareButton.disabled = downloadButton.disabled = true;
    for (const url of urls) URL.revokeObjectURL(url);
    urls = [];
    // Turn by turn for an imported track: its directions, as the Itinerary
    // gets them, on this explicit choice.
    if (options().steps && missingDirections(route)) {
      busy.textContent = 'Loading directions…';
      await deps.addDirections(route);
      if (mine !== version || deps.route() !== route) return false;
      available();
    }
    const o = options();
    jobs = [];
    const logical = pages(o);
    const elements = logical.map((page, i) =>
      pageElement(page, i + 1, logical.length, o),
    );
    const maps = jobs;
    jobs = null;
    // Laid out off screen, each map takes the room its page leaves, then
    // notes lines take what is still left, or are left out when too little.
    doc.replaceChildren(...elements);
    $('print-pages').textContent =
      o.format === 'pocket'
        ? '1 sheet, 8 pages'
        : `${elements.length / 4} ${elements.length === 4 ? 'sheet' : 'sheets'}, ${elements.length} pages`;
    const fills = [...doc.querySelectorAll<HTMLElement>('.print-fill')];
    for (const f of fills) f.hidden = true;
    for (const job of maps) {
      const body = job.box.closest<HTMLElement>('.print-body')!;
      const bottom = Math.max(
        ...[...body.children].map((e) => {
          const child = e as HTMLElement;
          return child.hidden ? 0 : child.offsetTop + child.offsetHeight;
        }),
      );
      const room = (body.clientHeight - bottom) / PX_PER_MM;
      job.height = Math.max(job.minMm, Math.min(job.maxMm, job.minMm + room));
      job.box.style.height = `${job.height}mm`;
    }
    for (const f of fills) f.hidden = false;
    for (const f of fills)
      if (f.offsetHeight / PX_PER_MM < MIN_NOTES) f.remove();
    busy.textContent = maps.length ? 'Drawing the maps…' : '';
    await Promise.all(maps.map((job) => job.draw(job.height))).catch(
      () => undefined,
    );
    if (mine !== version) return false;
    // The thumbnails show the pages in reading order.
    const [w, h] = pageMm(o.format);
    const scale = THUMB_WIDTH / (w * PX_PER_MM);
    preview.replaceChildren(
      ...elements.map((page) => {
        const frame = node('div', 'print-thumb');
        frame.style.width = `${THUMB_WIDTH}px`;
        frame.style.height = `${(h * PX_PER_MM * scale).toFixed(1)}px`;
        const copy = page.cloneNode(true) as HTMLElement;
        copy.style.transform = `scale(${scale.toFixed(4)})`;
        frame.append(copy);
        return frame;
      }),
    );
    busy.textContent = 'Making the PDF…';
    const images = await sheetImages(elements, o, mine).catch(() => null);
    if (mine !== version) return false;
    if (!images) {
      busy.textContent = 'The PDF could not be made.';
      return false;
    }
    pdf = new Blob([imagePdf(images, A4_MM[0], A4_MM[1])], {
      type: PDF_DOWNLOAD,
    });
    busy.textContent = '';
    shareButton.disabled = downloadButton.disabled = false;
    return true;
  }

  async function render() {
    available();
    await build();
  }

  async function send(share: boolean) {
    if (!pdf) return;
    const route = deps.route();
    const result = await exportFile(pdf, deps.fileName('pdf'), {
      share,
      types: PDF_TYPES,
      downloadType: PDF_DOWNLOAD,
    });
    // A cancelled share sends nothing, and says nothing.
    if (result === 'cancelled') return;
    track('route_printed');
    sheet.close();
    // Said over the planner, once the sheet has closed.
    const from = $('export');
    if (route && options().steps && missingDirections(route))
      notify({
        kind: 'error',
        message: 'PDF made without turns: directions are not available now.',
        from,
      });
    else if (!whole)
      notify({
        kind: 'warning',
        message:
          result === 'shared'
            ? 'PDF shared. A map in it is missing or incomplete.'
            : 'PDF download started. A map in it is missing or incomplete.',
        from,
      });
    else if (result === 'downloaded')
      notify({ kind: 'success', message: 'PDF download started.', from });
  }

  sheet.addEventListener('change', () => void render());
  shareButton.onclick = () => void send(true);
  downloadButton.onclick = () => void send(false);
  $('print-close').onclick = () => sheet.close();
  sheet.addEventListener('close', () => {
    version++;
    pdf = null;
    shots = new Map();
    for (const url of urls) URL.revokeObjectURL(url);
    urls = [];
    preview.replaceChildren();
    doc.replaceChildren();
    doc.hidden = true;
  });

  return {
    open() {
      doc.hidden = false;
      sheet.showModal();
      void render();
    },
    /**
     * Builds again while the sheet is open, when the weather, profile or
     * surface it can include has changed (a forecast that arrives turns its
     * option on).
     */
    refresh() {
      if (sheet.open) void render();
    },
  };
}

/** Each crossing kind in a count, one and many (English source text). */
const CROSSING_WORDS: Record<CrossingKind, [string, string]> = {
  bridge: ['bridge', 'bridges'],
  tunnel: ['tunnel', 'tunnels'],
  ferry: ['ferry', 'ferries'],
  toll: ['toll', 'tolls'],
  gate: ['gate', 'gates'],
  border: ['border', 'borders'],
};

/** A count and its word, whole where the language joins them its own way. */
function counted(count: string, what: string): string {
  const source = `${count} ${what}`;
  const whole = t(source);
  return whole === source ? `${count}${space()}${t(what)}` : whole;
}

/** A, B, C... for the weather cards and their marks. */
const letter = (i: number) =>
  i < 26 ? String.fromCharCode(65 + i) : String(i + 1);

/** 1, 2 or 5 times a power of ten, at most `meters`. */
function niceDistance(meters: number): number {
  const power = 10 ** Math.floor(Math.log10(meters));
  const n = meters / power;
  return (n >= 5 ? 5 : n >= 2 ? 2 : 1) * power;
}
