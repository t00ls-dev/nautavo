import { test, expect, type Page } from '@playwright/test';
import {
  base,
  boxSettled,
  coveredControls,
  hearPage,
  limited,
  mockRouting,
  routeReady,
  said,
  serverFailure,
  twoPointLink,
  openArea,
  overlapping,
  setLanguage,
} from './app-helpers';
import { chooseColoring, mapReady, mockBasemap, turnMap } from './map-helpers';
import {
  activityGpx,
  clusteredPeaksRide,
  extremeRide,
  ride,
} from './activity-fixture';

/** Requests to the routing, search, weather and elevation services. */
async function setup(page: Page, lang: 'en' | 'pt' = 'en') {
  const services: string[] = [];
  await page.route('https://**/*', (r) => {
    services.push(r.request().url());
    return r.fulfill({ status: 204 });
  });
  await mockBasemap(page);
  await page.addInitScript(() => {
    localStorage.setItem('detect-region', 'off');
    localStorage.setItem('distance-units', 'metric');
    localStorage.setItem('temperature-units', 'celsius');
  });
  await page.goto(`${base}${lang === 'pt' ? '?lang=pt' : ''}`);
  if (lang === 'en') await setLanguage(page, 'en');
  await mapReady(page);
  return services;
}
const importActivity = (page: Page, samples = ride()) =>
  page.locator('#import').setInputFiles({
    name: 'ride.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(activityGpx(samples)),
  });

test('a recording opens as an activity, apart from the planned route (#156)', async ({
  page,
}) => {
  const services = await setup(page);
  const before = page.url();
  await importActivity(page);
  const activity = page.locator('#activity');
  await expect(activity).toBeVisible();
  await expect(page.locator('#activity-title')).toHaveText('Morning ride');
  await expect(page.locator('#activity-stats')).toContainText('Moving time');
  await expect(page.locator('#activity-stats')).toContainText('3 min');
  await expect(page.locator('#activity-values')).toContainText('Heart rate');
  await expect(page.locator('#activity-values')).toContainText('Power');
  // The planner steps aside, untouched: its points, link and exports.
  await expect(page.locator('#points')).toBeHidden();
  await expect(page.locator('#download')).toBeHidden();
  await expect(page.locator('#activity-replay')).toBeVisible();
  // Fit route frames the activity; Lock editing, Undo and Redo step aside.
  await expect(page.locator('#undo')).toBeHidden();
  await expect(page.locator('#redo')).toBeHidden();
  await expect(page.locator('#fit')).toBeVisible();
  expect(page.url()).toBe(before);
  await expect(page.locator('.activity-marker')).toHaveCount(2);
  // Nothing about the activity is sent anywhere.
  expect(services.filter((url) => !url.includes('tiles'))).toEqual([]);

  await page.locator('#activity-close').click();
  await expect(activity).toBeHidden();
  await expect(page.locator('#points')).toBeVisible();
  await expect(page.locator('.activity-marker')).toHaveCount(0);
  await expect(page.locator('#status')).toHaveText(
    'Activity closed. The planned route is as you left it.',
  );
  expect(page.url()).toBe(before);
});

test('an activity without a name takes the file name (#156)', async ({
  page,
}) => {
  await setup(page);
  await page.locator('#import').setInputFiles({
    name: 'Serra da Estrela.gpx',
    mimeType: 'application/gpx+xml',
    buffer: Buffer.from(
      activityGpx(ride()).replace('<name>Morning ride</name>', ''),
    ),
  });
  await expect(page.locator('#activity-title')).toHaveText('Serra da Estrela');
});

test('Use as route imports the recording as before (#156)', async ({
  page,
}) => {
  await setup(page);
  await importActivity(page);
  await page.locator('#activity-route').click();
  await expect(page.locator('#activity')).toBeHidden();
  await expect(page.locator('#snackbar .snackbar-message')).toHaveText(
    'Route imported. Edits recalculate only the changed sections.',
  );
  await expect(page.locator('#location-0')).not.toHaveValue('');
});

test.describe('activity replay on a phone', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  test('plays at the recorded pace, shows its values and skips the pause', async ({
    page,
  }) => {
    await page.clock.install({ time: new Date('2026-11-20T09:00:00-03:00') });
    await setup(page);
    await importActivity(page);
    await page.locator('#activity-replay').click();
    const screen = page.locator('#nav-screen');
    await expect(screen).toBeVisible();
    // A data page, not navigation: no turn banner over the map.
    await expect(page.locator('.nav-banner')).toBeHidden();
    await expect(page.locator('#nav-activity')).toBeVisible();
    // No turns ahead in a recording: no list of them.
    await expect(page.locator('#nav-list-toggle')).toBeHidden();
    await expect(page.locator('#nav-replay-rate option')).toHaveText([
      '1×',
      '10×',
      '60×',
      '300×',
    ]);
    // At the start the grade is not known yet: the hyphen, without its unit.
    await expect(page.locator('.nav-activity-grade b')).toHaveText('-');
    await expect(page.locator('.nav-activity-grade small')).toHaveText('');
    // At 25 s: 125 m along, heart rate 122, 5 m/s.
    const range = page.locator('#nav-replay-position');
    const max = Number(await range.getAttribute('max'));
    await range.evaluate(
      (el: HTMLInputElement, value) => {
        el.value = String(value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      },
      Math.round((25 / 190) * max),
    );
    await expect(page.locator('.nav-activity-hr b')).toHaveText('122');
    await expect(page.locator('.nav-activity-grade small')).toHaveText('%');
    // Values stay in their columns whatever their digits.
    const columns = () =>
      page
        .locator('.nav-activity-value')
        .evaluateAll((cells) =>
          cells.map((c) => Math.round(c.getBoundingClientRect().x)),
        );
    const before = await columns();
    await expect(page.locator('.nav-activity-speed b')).toHaveText('18');
    // Navigation's speed badge, voice and compass have no place here.
    await expect(page.locator('#nav-speed')).toBeHidden();
    await expect(page.locator('#nav-voice')).toBeHidden();
    await expect(page.locator('#nav-time')).toHaveText('0:25');
    await range.evaluate(
      (el: HTMLInputElement, value) => {
        el.value = String(value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      },
      Math.round((60 / 190) * max),
    );
    await expect(page.locator('#nav-time')).toHaveText('1:00');
    expect(await columns()).toEqual(before);
    // Values shown: a value taken off stays off on this device.
    // Taps, as on a phone: the screen cancels touches on the map.
    await page.locator('#nav-values').tap();
    await page.locator('#nav-values-menu label', { hasText: 'Cadence' }).tap();
    await expect(
      page.locator('#nav-values-menu input').nth(2),
    ).not.toBeChecked();
    await expect(page.locator('.nav-activity-cadence')).toBeHidden();
    // Temperature and time of day start hidden; cadence joins them.
    expect(
      await page.evaluate(() => localStorage.getItem('activity-values')),
    ).toBe('temperature,clock,cadence');
    await page.locator('#nav-values-menu label', { hasText: 'Speed' }).tap();
    await expect(page.locator('.nav-activity-speed')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.locator('#nav-values-menu')).toBeHidden();
    // Playing past the pause jumps it and says so.
    await range.evaluate(
      (el: HTMLInputElement, value) => {
        el.value = String(value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      },
      Math.round((95 / 190) * max),
    );
    // The replay moves only as the test runs the paused clock: a running
    // one let a busy machine carry it past the moments checked below.
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    // At 10×, 2 s of play covers 20 s of the ride past the pause.
    await page.locator('#nav-replay-rate').selectOption('10');
    const toggle = page.locator('#nav-replay-toggle');
    await expect(toggle).toHaveAttribute('aria-label', 'Play');
    await toggle.click();
    // Its accessible name and tooltip follow the state.
    await expect(toggle).toHaveAttribute('aria-label', 'Pause');
    await expect(toggle).toHaveAttribute('title', 'Pause');
    await page.clock.runFor(2000);
    const notices = page.locator('#nav-replay-notices > .nav-chip');
    // Records passed together stack: the heart rate reached its highest
    // right after the pause.
    await expect(notices).toHaveText([
      'Max. HR140 bpm',
      'Stop of 2 min skipped',
    ]);
    // Jumping to the end passes the top speed and the highest point
    // together; the highest point, the last one, says so in the color of
    // its map label. A jump, not every frame of the way: the software map
    // drawing each one is slow on a busy machine.
    await page.clock.fastForward(8000);
    const notice = notices.last();
    await expect(notice.locator('span')).toHaveText('Highest point');
    await expect(notice.locator('b')).toHaveText('30 m');
    await expect(notice).toHaveClass(/activity-peak-altitude/);
    await expect(notice).toHaveCSS('border-top-color', 'rgb(116, 66, 11)');
    // The ones from before the jump have left; these leave 5 s after they
    // came.
    await expect(notices).toHaveCount(2);
    await page.clock.fastForward(5000);
    await expect(notices).toHaveCount(0);
    await page.locator('#nav-stop').click();
    await expect(screen).toBeHidden();
    await expect(page.locator('#activity-replay')).toBeFocused();
  });
});

for (const [width, height] of [
  [320, 640],
  [390, 844],
  [1280, 800],
] as const)
  for (const lang of ['en', 'pt'] as const)
    test(`the activity view and its replay fit at ${width} px in ${lang} (#156)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await setup(page, lang);
      await importActivity(page);
      await expect(page.locator('#activity')).toBeVisible();
      // Every value on one line, nothing past the panel's edge.
      const clipped = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '#activity-values li, #activity-stats > div',
          ),
        ]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.textContent),
      );
      expect(clipped).toEqual([]);
      expect(
        await overlapping(page, [
          '#activity-values li',
          '#activity-stats > div',
        ]),
      ).toEqual([]);
      // The panel scrolls: each of its last buttons in view, nothing covers
      // it (the half sheet, above the main navigation, holds one at a time
      // at 320 px).
      for (const id of ['#activity-share', '#activity-close']) {
        await page.locator(id).scrollIntoViewIfNeeded();
        expect(await coveredControls(page, id)).toEqual([]);
      }
      await page.locator('#activity-replay').click();
      await expect(page.locator('#nav-activity')).toBeVisible();
      expect(
        await overlapping(page, [
          '.nav-activity',
          '.nav-banner',
          '.nav-map-tools',
          '.nav-bar',
          '#nav-speed',
        ]),
      ).toEqual([]);
      expect(await coveredControls(page, '#nav-screen')).toEqual([]);
    });

for (const [width, height] of [
  [320, 640],
  [390, 844],
  [844, 390],
  [1280, 800],
])
  test(`the values played fill every line evenly at ${width} px (#156)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await setup(page);
    await importActivity(page);
    await page.locator('#activity-replay').click();
    await expect(page.locator('#nav-activity')).toBeVisible();
    await page.locator('#nav-values').click();
    const choices = page.locator('#nav-values-menu input');
    const total = await choices.count();
    for (let i = 0; i < total; i++) await choices.nth(i).check();
    // Every number of values, from all of them down to one.
    for (let shown = total; shown >= 1; shown--) {
      await expect(page.locator('.nav-activity-value:visible')).toHaveCount(
        shown,
      );
      const problems = await page.locator('#nav-activity').evaluate((grid) => {
        const lines = new Map<number, DOMRect[]>();
        for (const cell of grid.children) {
          const box = cell.getBoundingClientRect();
          if (!box.width) continue;
          const top = Math.round(box.top);
          lines.set(top, [...(lines.get(top) ?? []), box]);
        }
        const inner = grid.clientWidth;
        const sizes = [...lines.values()].map((line) => line.length);
        return [...lines.values()]
          .filter((line) => {
            const widths = line.map((box) => box.width);
            return (
              Math.max(...widths) - Math.min(...widths) > 1 ||
              Math.abs(widths.reduce((a, b) => a + b, 0) - inner) > 1
            );
          })
          .map((line) => `uneven line of ${line.length}`)
          .concat(
            Math.max(...sizes) - Math.min(...sizes) > 1
              ? [`lines of ${sizes.join('+')}`]
              : [],
            [...grid.querySelectorAll('.nav-activity-reading')]
              .filter((e) => e.scrollWidth > e.clientWidth + 1)
              .map((e) => `cut ${e.textContent}`),
          );
      });
      expect(problems, `${shown} values`).toEqual([]);
      await choices.nth(shown - 1).uncheck();
    }
    await expect(page.locator('#nav-activity')).toBeHidden();
  });

test('charts share one cursor that shows the point on the map (#156)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const services = await setup(page);
  await importActivity(page);
  // Open on a wide screen, one chart per channel recorded.
  await expect(page.locator('#activity-charts-row')).toHaveAttribute('open');
  await expect(page.locator('.activity-chart-head > .sr-only')).toHaveText([
    'Altitude',
    'Speed',
    'Heart rate',
    'Cadence',
    'Power',
  ]);
  await expect(page.locator('.activity-chart-hr b')).toHaveText(
    'avg. 132 · max. 140 bpm',
  );
  // The 2 min pause takes no distance: a tick at its place on every chart.
  await expect(page.locator('.chart-tick')).toHaveCount(5);
  const svg = page.locator('.activity-chart-hr .activity-chart-svg');
  const box = (await svg.boundingBox())!;
  // A fifth of the way: 200 m, before the pause, heart rate 124.
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
  await expect(page.locator('.activity-chart-hr b')).toHaveText('124 bpm');
  await expect(page.locator('.activity-chart-power b')).toHaveText('200 W');
  // Every chart's guide at that point (a vertical line has no width to see).
  expect(
    await page
      .locator('.activity-chart .chart-guide')
      .evaluateAll((lines) =>
        lines.map((l) => (l as SVGLineElement).style.display),
      ),
  ).toEqual(['', '', '', '', '']);
  await expect(page.locator('.activity-chart-readout')).toContainText('0.2 km');
  await expect(page.locator('div.chart-cursor')).toHaveCount(1);
  await page.mouse.move(box.x + box.width / 2, box.y - 200);
  await expect(page.locator('div.chart-cursor')).toHaveCount(0);
  await expect(page.locator('.activity-chart-hr b')).toHaveText(
    'avg. 132 · max. 140 bpm',
  );
  expect(services.filter((url) => !url.includes('tiles'))).toEqual([]);
});

test('the recorded track is colored by its own zones while it is open (#156)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await setup(page);
  const option = (id: string) => page.locator(`[data-coloring="${id}"]`);
  await page.locator('#layers-toggle').click();
  // The activity colorings show only while an activity is open.
  await expect(option('activity-hr')).toBeHidden();
  await page.keyboard.press('Escape');
  await importActivity(page);
  await page.locator('#layers-toggle').click();
  await expect(option('activity-speed')).toBeVisible();
  await expect(option('activity-power')).toBeVisible();
  await expect(option('grade')).toHaveAttribute('aria-disabled', 'false');
  // Only what the activity can draw is listed, not planner data the view
  // would have to request.
  for (const id of ['surface', 'daylight'])
    await expect(option(id)).toBeHidden();
  await option('activity-hr').click();
  await expect(option('activity-hr')).toHaveAttribute('aria-checked', 'true');
  const legend = page.locator('.route-legend');
  await expect(legend).toBeVisible();
  await expect(legend.locator('.route-legend-unit')).toHaveText('bpm');
  await expect(legend.locator('.route-legend-tick')).toHaveCount(4);
  await page.keyboard.press('Escape');
  // Not a device preference: closing the activity brings the planner's back.
  expect(
    await page.evaluate(() => localStorage.getItem('route-coloring')),
  ).toBeNull();
  await page.locator('#activity-close').click();
  await expect(legend).toBeHidden();
  await page.locator('#layers-toggle').click();
  await expect(option('none')).toHaveAttribute('aria-checked', 'true');
  await expect(option('activity-hr')).toBeHidden();
});

test('a value the activity did not record is not offered as a coloring (#156)', async ({
  page,
}) => {
  await setup(page);
  await importActivity(
    page,
    ride().map((sample) => {
      delete sample.power;
      return sample;
    }),
  );
  await page.locator('#layers-toggle').click();
  await expect(page.locator('[data-coloring="activity-hr"]')).toBeVisible();
  await expect(page.locator('[data-coloring="activity-power"]')).toBeHidden();
  await expect(
    page.locator('.coloring-reason:not(:empty):visible'),
  ).toHaveCount(0);
});

/** What `peakLabels.read` gives for the labels on screen now (#544). */
interface PeakRead {
  /** Everything a drawn label or its line covers, and labels missing. */
  problems: string[];
  /** Each label's middle from its point, px; null while it is hidden. */
  at: ({ x: number; y: number } | null)[];
}
/**
 * Puts `window.peakLabels` in the page: `read` checks the labels as drawn now,
 * `painted` as the next frame draws them. The labels take one font.
 */
function peakLabelsInPage() {
  type Point = { x: number; y: number };
  const all = (selector: string) => [
    ...document.querySelectorAll<HTMLElement>(selector),
  ];
  const drawn = (e: Element) => e.checkVisibility({ visibilityProperty: true });
  const box = (e: Element) => e.getBoundingClientRect();
  /** Boxes overlap by more than the half pixel layout rounds away. */
  const meet = (a: DOMRect, b: DOMRect) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  // Markers stand on whole pixels: what passes 1 px inside an edge is on it.
  const inside = ({ x, y }: Point, b: DOMRect, edge = 1) =>
    x > b.left + edge &&
    x < b.right - edge &&
    y > b.top + edge &&
    y < b.bottom - edge;
  const read = () => {
    const map = box(document.querySelector('#map')!);
    const covers = all(
      '#sheet, #sheet header, #map-note, #map > .map-corner > :not(.map-action-control), .map-action-control > *, #map > .map-credits',
    )
      .filter(drawn)
      .map(box);
    const ends = all('.activity-marker').map(box);
    const problems: string[] = [];
    const labels = all('.activity-peak').map((chip) => {
      const marker = box(chip.parentElement!),
        point = { x: marker.left, y: marker.top },
        line = chip.parentElement!.querySelector('.activity-peak-line');
      // The line's own box is turned with it: its points, one each 1%.
      const { a, b } = new DOMMatrix(
        line ? getComputedStyle(line).transform : '',
      );
      const length = line instanceof HTMLElement ? line.offsetWidth : 0;
      // The square its ring takes, as drawn.
      const ring =
        parseFloat(getComputedStyle(chip.parentElement!, '::before').width) / 2;
      return {
        name: chip.textContent,
        point,
        ring: new DOMRect(point.x - ring, point.y - ring, 2 * ring, 2 * ring),
        box: box(chip),
        drawn: drawn(chip),
        line:
          line && drawn(line)
            ? Array.from({ length: 100 }, (_, i) => ({
                x: point.x + (a * length * i) / 100,
                y: point.y + (b * length * i) / 100,
              }))
            : [],
      };
    });
    for (const label of labels) {
      const seen = (edge: number) =>
        inside(label.point, map, edge) &&
        !covers.some((c) => inside(label.point, c, -edge));
      if (label.drawn ? !seen(-1) : seen(1))
        problems.push(
          `${label.name} ${label.drawn ? 'without its point' : 'missing'}`,
        );
      if (!label.drawn) continue;
      const others = labels.filter((other) => other !== label && other.drawn);
      const hits: [string, boolean][] = [
        [
          'leaves the map',
          label.box.left < map.left - 0.5 ||
            label.box.top < map.top - 0.5 ||
            label.box.right > map.right + 0.5 ||
            label.box.bottom > map.bottom + 0.5,
        ],
        ['is under the interface', covers.some((c) => meet(c, label.box))],
        ['covers an end', ends.some((end) => meet(end, label.box))],
        ['covers a label', others.some((other) => meet(other.box, label.box))],
        // Also one that shows in part at an edge, its own label hidden.
        [
          "covers a point's ring",
          labels.some((o) => o !== label && meet(o.ring, label.box)),
        ],
        [
          'has its line over an end',
          ends.some(
            (end) =>
              !inside(label.point, end, -1) &&
              label.line.some((p) => inside(p, end)),
          ),
        ],
        [
          'has its line over a label',
          others.some((o) => label.line.some((p) => inside(p, o.box))),
        ],
      ];
      for (const [what, is] of hits)
        if (is) problems.push(`${label.name} ${what}`);
    }
    return {
      problems,
      at: labels.map(({ point, box, drawn }) =>
        drawn
          ? {
              x: box.left + box.width / 2 - point.x,
              y: box.top + box.height / 2 - point.y,
            }
          : null,
      ),
    };
  };
  /** The labels as the next frame paints them, after the app's size observers. */
  const painted = () =>
    new Promise<PeakRead>((done) => {
      const probe = document.createElement('i');
      probe.style.cssText =
        'position:fixed;visibility:hidden;width:1px;height:1px';
      document.body.append(probe);
      new ResizeObserver((_, observer) => {
        observer.disconnect();
        probe.remove();
        done(read());
      }).observe(probe);
    });
  /** Where the middle one of the three points is. */
  const middle = () => {
    const map = box(document.querySelector('#map')!),
      point = box(document.querySelector('.activity-peak-hr')!);
    return (window as unknown as PeakWindow).plannerMap
      .gl()
      .unproject([point.left - map.left, point.top - map.top]);
  };
  (window as unknown as PeakWindow).peakLabels = { read, painted, middle };
  // One font, so the labels have the same width on every machine.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(".activity-peak { font-family: 'DejaVu Sans' }");
  document.adoptedStyleSheets.push(sheet);
}
/** How many labels are over 8 px from where they were, from their points. */
const jumped = (before: PeakRead, now: PeakRead) =>
  now.at.filter((at, i) => {
    const was = before.at[i];
    return at && was && Math.hypot(at.x - was.x, at.y - was.y) > 8;
  }).length;
interface GL {
  jumpTo(camera: Record<string, unknown>): void;
  easeTo(
    camera: Record<string, unknown> & { easing: (t: number) => number },
  ): void;
  project(at: unknown): { x: number; y: number };
  unproject(at: [number, number]): unknown;
  panBy(by: [number, number], options: object): void;
  getZoom(): number;
  isMoving(): boolean;
}
interface PeakWindow {
  plannerMap: { gl(): GL };
  peakLabels: {
    read(): PeakRead;
    painted(): Promise<PeakRead>;
    middle(): unknown;
  };
}
/**
 * Jumps over 8 px allowed over the test's zoom, turn and zoom out, on the same
 * frames every time: 14 as it should be, 10 to 15 with labels narrower or
 * wider, 33 or more when a label keeps only its side, not its place.
 */
const PEAK_JUMPS = 16;
/** A frame of the page's clock, as Playwright steps it, ms: 60 a second. */
const FRAME = 16;
/** When the page opens for `peakRide`, and when its clock stops, always. */
const RIDE_OPENS = Date.parse('2026-11-20T09:00:00-03:00'),
  RIDE_STARTS = RIDE_OPENS + 60_000;
/**
 * Animates the map to `camera` around the peaks and reads the labels on every
 * frame as painted. The clock, installed at `RIDE_OPENS` and stopped at
 * `RIDE_STARTS`, moves only from one frame to the next, so a slow machine
 * shows the same frames as a fast one.
 */
async function peakRide(page: Page, camera: object, duration: number) {
  const problems = new Set<string>();
  let jumps = 0,
    before = await readPeaks(page);
  await page.evaluate(
    ([camera, duration]) => {
      const { plannerMap, peakLabels } = window as unknown as PeakWindow;
      plannerMap.gl().easeTo({
        ...camera,
        around: peakLabels.middle(),
        duration,
        essential: true,
        easing: (t) => t,
      });
    },
    [camera, duration] as const,
  );
  for (let moving = true; moving;) {
    await page.clock.runFor(FRAME);
    const now = await page.evaluate(async () => {
      const { plannerMap, peakLabels } = window as unknown as PeakWindow;
      const gl = plannerMap.gl(),
        read = await peakLabels.painted();
      return { ...read, zoom: gl.getZoom(), moving: gl.isMoving() };
    });
    for (const problem of now.problems)
      problems.add(`${problem} at zoom ${now.zoom.toFixed(1)}`);
    jumps += jumped(before, now);
    before = now;
    moving = now.moving;
  }
  return { problems: [...problems], jumps };
}
const readPeaks = (page: Page) =>
  page.evaluate(() => (window as unknown as PeakWindow).peakLabels.read());
/** Opens a ride whose peaks are close together, ready for `readPeaks`. */
async function openPeaks(page: Page, at?: number) {
  await setup(page);
  await page.evaluate(peakLabelsInPage);
  await importActivity(page, clusteredPeaksRide(at));
  await expect(page.locator('.activity-peak')).toHaveCount(3);
  // The opening frame, fitted again once the summary has its height.
  await boxSettled(page, '.activity-start');
}
/**
 * The page's coordinates of the peak labels' middle point, and the map moved
 * so that it is at `x`, `y` px from the map's corner at `zoom`.
 */
const peakTo = (page: Page, x: number, y: number, zoom: number) =>
  page.evaluate(
    ([x, y, zoom]) => {
      const { plannerMap, peakLabels } = window as unknown as PeakWindow;
      const gl = plannerMap.gl(),
        map = document.querySelector('#map')!.getBoundingClientRect();
      gl.jumpTo({ zoom, around: peakLabels.middle() });
      const now = document
        .querySelector('.activity-peak-hr')!
        .getBoundingClientRect();
      gl.panBy([now.left - map.left - x, now.top - map.top - y], {
        duration: 0,
      });
    },
    [x, y, zoom] as const,
  );

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [1440, 900],
] as const)
  test(`peak labels cover nothing at any zoom or turn at ${width}x${height} (#544)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    // At the start, halfway and at the end, with the ends' marks near.
    for (const at of [0, 200, 397]) {
      await openPeaks(page, at);
      const problems = await page.evaluate(() => {
        const { plannerMap, peakLabels } = window as unknown as PeakWindow;
        const gl = plannerMap.gl(),
          around = peakLabels.middle();
        const found = peakLabels.read().problems.map((p) => `opening: ${p}`);
        for (const zoom of [10, 11, 12, 13, 14, 15, 16, 17])
          for (const bearing of [0, 45, 90, 180]) {
            gl.easeTo({ zoom, bearing, around, duration: 0, easing: (t) => t });
            for (const problem of peakLabels.read().problems)
              found.push(`zoom ${zoom} turned ${bearing}: ${problem}`);
          }
        return found;
      });
      expect(problems, `peaks from step ${at}`).toEqual([]);
    }
  });

test('peak labels cover nothing during a zoom and a turn, and seldom jump (#544)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: RIDE_OPENS });
  await openPeaks(page);
  await page.clock.pauseAt(RIDE_STARTS);
  // The compass comes over the map during the turn, beside the labels.
  let jumps = 0;
  for (const camera of [{ zoom: 16.5 }, { bearing: 170 }, { zoom: 10 }]) {
    const seen = await peakRide(page, camera, 1200);
    expect(seen.problems).toEqual([]);
    jumps += seen.jumps;
  }
  expect(jumps).toBeLessThanOrEqual(PEAK_JUMPS);
});

/**
 * Jumps over 8 px allowed over the test's zooms and pans in one step: 18 as it
 * should be, 16 to 19 with labels narrower or wider, 36 or more when they are
 * placed anew for any shorter line.
 */
const PEAK_STEP_JUMPS = 20;
test('peak labels seldom jump when the view changes in one step (#544)', async ({
  page,
}) => {
  // As the zoom buttons, the keyboard and a resize change it then.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 667, height: 375 });
  let jumps = 0;
  for (const at of [0, 200, 397]) {
    await openPeaks(page, at);
    const seen = await page.evaluate(() => {
      const { plannerMap, peakLabels } = window as unknown as PeakWindow;
      const gl = plannerMap.gl(),
        around = peakLabels.middle();
      const reads = [peakLabels.read()];
      for (const zoom of [13, 14, 15, 16, 15, 14, 13, 12, 11, 10, 11, 12, 13]) {
        gl.easeTo({ zoom, around, duration: 400, easing: (t) => t });
        reads.push(peakLabels.read());
      }
      for (const [x, y] of [
        ...[40, 40, 40, -40, -40, -40, -40, -40, -40, 40, 40, 40].map((x) => [
          x,
          0,
        ]),
        ...[40, 40, -40, -40, -40, -40, 40, 40].map((y) => [0, y]),
      ]) {
        gl.panBy([x, y], { duration: 400 });
        reads.push(peakLabels.read());
      }
      return reads;
    });
    expect(
      seen.flatMap(({ problems }) => problems),
      `peaks from step ${at}`,
    ).toEqual([]);
    seen.forEach((now, i) => (jumps += i ? jumped(seen[i - 1], now) : 0));
  }
  expect(jumps).toBeLessThanOrEqual(PEAK_STEP_JUMPS);
});

test('peak labels stay clear of a compass that appears during a turn (#544)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: RIDE_OPENS });
  await openPeaks(page);
  const compass = page.locator('#compass');
  await expect(compass).toBeHidden();
  // Where the compass comes: read from a turned map, then turned back.
  await turnMap(page, 20);
  await expect(compass).toBeVisible();
  const place = (await compass.boundingBox())!,
    map = (await page.locator('#map').boundingBox())!;
  await turnMap(page, 0);
  await expect(compass).toBeHidden();
  await peakTo(
    page,
    place.x - map.x - 50,
    place.y - map.y + place.height / 2,
    11,
  );
  expect((await readPeaks(page)).problems).toEqual([]);
  await page.clock.pauseAt(RIDE_STARTS);
  const { problems } = await peakRide(page, { bearing: 20 }, 600);
  await expect(compass).toBeVisible();
  expect(problems).toEqual([]);
});

test('peak labels keep clear after a pan, the sheet, a turned phone and other units (#544)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPeaks(page);
  const clear = (what: string) =>
    expect
      .poll(async () => (await readPeaks(page)).problems, { message: what })
      .toEqual([]);
  const map = (await page.locator('#map').boundingBox())!;
  const sheetTop = (await page.locator('#sheet').boundingBox())!.y;
  // A pan that ends with the points close to the sheet and to the map's edge.
  await peakTo(page, 60, sheetTop - map.y - 60, 13);
  await page.evaluate(() =>
    (window as unknown as PeakWindow).plannerMap
      .gl()
      .panBy([40, -40], { duration: 0 }),
  );
  await clear('pan');
  // The sheet closed, with the points near the map's bottom, and open again.
  await page.locator('#panel-toggle').click();
  await boxSettled(page, '#sheet');
  await clear('sheet closed');
  await page.locator('#panel-toggle').click();
  await boxSettled(page, '#sheet');
  await clear('sheet open');
  await page.setViewportSize({ width: 844, height: 390 });
  await clear('phone turned');
  await page.setViewportSize({ width: 390, height: 844 });
  await clear('phone turned back');
  // Longer values in place, with no movement of the map.
  await setLanguage(page, 'pt');
  await clear('Portuguese');
  await openArea(page, 'settings');
  await page.locator('#distance-units').selectOption('imperial');
  await openArea(page, 'plan');
  await expect(
    page.locator('.activity-peak-altitude.activity-peak'),
  ).toHaveText(/ft|pés/);
  await clear('miles');
});

test('a peak label leaves with its point and comes back with it (#544)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPeaks(page);
  await peakTo(page, 195, 150, 14);
  for (const by of [
    [20, 0],
    [-20, 0],
    [0, 20],
    [0, -20],
  ] as const) {
    // Out, a step at a time, until no point is on the free map, and back.
    const reads = await page.evaluate(([x, y]) => {
      const { plannerMap, peakLabels } = window as unknown as PeakWindow;
      const reads = [peakLabels.read()];
      for (const way of [1, -1])
        for (let step = 0; step < 30; step++) {
          plannerMap.gl().panBy([way * x, way * y], { duration: 0 });
          reads.push(peakLabels.read());
        }
      return reads;
    }, by);
    expect(reads.flatMap(({ problems }) => problems)).toEqual([]);
    const shown = reads.map(({ at }) => at.filter((a) => a !== null).length);
    expect([shown[0], Math.min(...shown), shown.at(-1)]).toEqual([3, 0, 3]);
  }
  // What a screen reader gets does not change with them: the summary's text.
  for (const label of await page.locator('.activity-peak').all())
    await expect(label).toHaveAttribute('aria-hidden', 'true');
});

test('a tap on the line of a peak label reaches the map (#544)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPeaks(page, 0);
  const hits = [];
  for (const zoom of [12, 13, 14, 15]) {
    // At the map's left edge only one label fits beside its point.
    await peakTo(page, 6, 150, zoom);
    hits.push(
      ...(await page
        .locator('.activity-peak-line:not(.away)')
        .evaluateAll((lines) =>
          lines.map((line) => {
            const { left, top, width, height } = line.getBoundingClientRect();
            return document
              .elementFromPoint(left + width / 2, top + height / 2)!
              .classList.contains('maplibregl-canvas');
          }),
        )),
    );
  }
  expect(hits).toContain(true);
  expect(hits).not.toContain(false);
});

test("the charts' mark shows over the peak labels (#544)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openPeaks(page);
  const chart = (await page
    .locator('.activity-chart-hr .activity-chart-svg')
    .boundingBox())!;
  const order = (selector: string) =>
    page
      .locator(selector)
      .evaluateAll((all) => all.map((e) => Number(getComputedStyle(e).zIndex)));
  await page.mouse.move(chart.x + chart.width / 2, chart.y + chart.height / 2);
  const [mark] = await order('.chart-cursor');
  expect(mark).toBeGreaterThan(
    Math.max(...(await order('.activity-peak-dot'))),
  );
});

/** Peak labels covering one another or not whole on the map. */
async function peakProblems(page: Page) {
  const problems = await overlapping(page, ['.activity-peak']);
  const map = (await page.locator('#map').boundingBox())!;
  for (const peak of await page.locator('.activity-peak').all()) {
    const b = (await peak.boundingBox())!;
    if (
      b.x < map.x ||
      b.y < map.y ||
      b.x + b.width > map.x + map.width ||
      b.y + b.height > map.y + map.height
    )
      problems.push(`${await peak.textContent()} leaves the map`);
  }
  return problems;
}
for (const [width, height] of [
  [320, 568],
  [390, 844],
  [1280, 800],
] as const)
  test(`peak labels close together take different sides at ${width}x${height} (#156)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await setup(page);
    await importActivity(page, clusteredPeaksRide());
    const peaks = page.locator('.activity-peak');
    await expect(peaks).toHaveCount(3);
    await expect.poll(() => peakProblems(page)).toEqual([]);
  });

test('the fastest point, highest heart rate and highest point are marked (#156)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await setup(page);
  await importActivity(page, extremeRide());
  const peaks = page.locator('.activity-peak');
  await expect(peaks).toHaveCount(3);
  await expect(page.locator('.map-extreme.activity-peak-hr')).toHaveText(
    '190 bpm',
  );
  await expect(page.locator('.map-extreme.activity-peak-altitude')).toHaveText(
    '2,400 m',
  );
  expect(await peakProblems(page)).toEqual([]);
  await page.locator('#activity-close').click();
  await expect(peaks).toHaveCount(0);
});

for (const [width, height] of [
  [320, 640],
  [360, 740],
  [390, 844],
  [430, 932],
  [667, 375],
  [1440, 900],
] as const)
  for (const lang of ['en', 'pt'] as const)
    test(`the charts of a long recording fit at ${width}x${height} in ${lang} (#156)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await setup(page, lang);
      // Miles: the longest speed and distance labels.
      await page.addInitScript(() =>
        localStorage.setItem('distance-units', 'imperial'),
      );
      await page.reload();
      await mapReady(page);
      await importActivity(page, extremeRide());
      // Four-digit values grouped as every other label, here and in the
      // power chart alike.
      await expect(page.locator('#activity-values')).toContainText(
        lang === 'pt' ? '1.290 W, máx. 1.700' : '1,290 W, max. 1,700',
      );
      const row = page.locator('#activity-charts-row');
      // Closed on a phone, where the summary fills the half sheet; open on a
      // wide screen.
      if (width < 760 || height <= 500) {
        await expect(row).not.toHaveAttribute('open');
        await row.locator('summary').click();
      } else await expect(row).toHaveAttribute('open');
      await expect(page.locator('.activity-chart')).toHaveCount(5);
      const clipped = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '.activity-chart-head, .chart-axis, .activity-chart-readout',
          ),
        ]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.textContent),
      );
      expect(clipped).toEqual([]);
      // Every header on one line.
      const tall = await page
        .locator('.activity-chart-head')
        .evaluateAll(
          (heads) =>
            heads.filter((h) => h.getBoundingClientRect().height > 24).length,
        );
      expect(tall).toBe(0);
    });

test('replay notices leave the position mark in sight on a small phone held sideways (#544)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.clock.install({ time: new Date('2026-11-20T09:00:00-03:00') });
  await setup(page);
  await importActivity(page, extremeRide());
  await page.locator('#activity-replay').click();
  await page.locator('#nav-replay-rate').selectOption('300');
  await page.locator('#nav-replay-toggle').click();
  await page.clock.runFor(1000);
  // The newest stays whatever had to leave for it.
  await expect(
    page.locator('#nav-replay-notices > .nav-chip').last(),
  ).toContainText('Max. power');
  expect(
    await overlapping(page, [
      '#nav-replay-notices > .nav-chip',
      '.nav-position',
    ]),
  ).toEqual([]);
});

test.describe('activity replay notices', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  test('records passed together stack and leave on their own (#156)', async ({
    page,
  }) => {
    await page.clock.install({ time: new Date('2026-11-20T09:00:00-03:00') });
    await setup(page);
    // Heart rate, cadence and power all peak on the last point.
    await importActivity(page, extremeRide());
    const topSpeed = await page
      .locator('.map-extreme.activity-peak-speed')
      .textContent();
    await page.locator('#activity-replay').click();
    await page.locator('#nav-replay-rate').selectOption('300');
    await page.locator('#nav-replay-toggle').click();
    await page.clock.runFor(1000);
    const notices = page.locator('#nav-replay-notices > .nav-chip');
    await expect(notices.locator('span')).toHaveText([
      'Max. speed',
      'Max. HR',
      'Max. cadence',
      'Max. power',
    ]);
    // The same value as the peak's label on the planner map.
    await expect(notices.first().locator('b')).toHaveText(topSpeed!);
    // Each in its value's color, apart from the others.
    await expect(notices.nth(1)).toHaveClass(/activity-peak-hr/);
    expect(
      await overlapping(page, ['#nav-replay-notices > .nav-chip']),
    ).toEqual([]);
    await page.clock.runFor(5000);
    await expect(notices).toHaveCount(0);
  });
});

for (const language of ['en', 'pt'] as const)
  for (const altitude of [true, false])
    test(`an activity ${altitude ? 'with' : 'without'} altitude opened over a Grade that failed says nothing of it, in ${language} (#563)`, async ({
      page,
    }) => {
      await setup(page, language);
      await mockRouting(page);
      await page.route('**/v1/elevation?**', (r) => r.fulfill(serverFailure));
      await page.goto(twoPointLink(language));
      await routeReady(page);
      await chooseColoring(page, 'grade');
      const retry = page.locator('.route-legend-retry');
      await expect(retry).toBeVisible();
      await page.waitForTimeout(300);
      await hearPage(page);
      const gpx = activityGpx(ride());
      await page.locator('#import').setInputFiles({
        name: 'ride.gpx',
        mimeType: 'application/gpx+xml',
        buffer: Buffer.from(
          altitude ? gpx : gpx.replace(/<ele>[^<]*<\/ele>/g, ''),
        ),
      });
      await expect(page.locator('#activity')).toBeVisible();
      await page.waitForTimeout(500);
      const loaded =
        language === 'pt' ? 'Inclinação carregada.' : 'Grade loaded.';
      const failed =
        language === 'pt' ? 'Elevação indisponível.' : 'Elevation unavailable.';
      expect(await said(page)).not.toContain(loaded);
      // Closed, the legend is as it was, which was said.
      await page.locator('#activity-close').click();
      await expect(retry).toBeVisible();
      await page.waitForTimeout(500);
      const heard = await said(page);
      expect(heard).not.toContain(loaded);
      expect(heard).not.toContain(failed);
    });

for (const language of ['en', 'pt'] as const)
  test(`an activity opened while Grade's usage limit counts down does not say the wait again, in ${language} (#563)`, async ({
    page,
  }) => {
    await setup(page, language);
    await mockRouting(page);
    await page.route('**/v1/elevation?**', (r) => r.fulfill(limited(60)));
    await page.goto(twoPointLink(language));
    await routeReady(page);
    await chooseColoring(page, 'grade');
    const legend = page.locator('.route-legend-status');
    const wait = language === 'pt' ? 'Limite de uso' : 'usage limit';
    await expect(legend).toContainText(wait);
    // Seconds go by after the one that was said.
    const first = await legend.textContent();
    await expect(legend).not.toHaveText(first!);
    await page.waitForTimeout(300);
    await hearPage(page);
    await importActivity(page);
    await expect(page.locator('#activity')).toBeVisible();
    await page.waitForTimeout(500);
    await page.locator('#activity-close').click();
    await expect(legend).toContainText(wait);
    await page.waitForTimeout(500);
    expect((await said(page)).filter((words) => words.includes(wait))).toEqual(
      [],
    );
  });
