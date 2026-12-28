import { expect, test, type Page, type Route } from '@playwright/test';
import { defaults, encodeState, meters } from '../src/core';
import { decodePolyline } from '../src/routing';
import { chooseUnits } from './unit-settings';
import { chooseColoring, coloringKinds, mockBasemap } from './map-helpers';
import {
  answerLate,
  base,
  drawIn,
  exportAs,
  holdRequests,
  openTab,
  overlapping,
  PLANNER_OVERLAYS,
  setLanguage,
  serverFailure,
  hearPage,
  heardOnce,
  said,
} from './app-helpers';

/**
 * A mocked Valhalla `/trace_attributes`: one edge between each pair of sent
 * points, gravel between longitude 0.3 and 0.5 and paved elsewhere; a toll
 * booth near 0.2, a bridge from 0.6 to 0.62, a tunnel from 0.7 to 0.72 and a
 * ferry from 0.8 to 0.85 (#39); a shoulder mapped from 0.1 to 0.25 (#50).
 */
function traceAnswer(body: string, gravel = [0.3, 0.5]) {
  const coords = decodePolyline(
    (JSON.parse(body) as { encoded_polyline: string }).encoded_polyline,
  );
  let toll = false;
  const edges = coords.slice(1).map((c, i) => {
    const middle = (c[1] + coords[i][1]) / 2;
    const at = (low: number, high: number) => middle > low && middle < high;
    const booth = !toll && c[1] >= 0.2;
    if (booth) toll = true;
    return {
      length: meters(coords[i], c) / 1000,
      surface: at(gravel[0], gravel[1]) ? 'gravel' : 'paved_smooth',
      bridge: at(0.6, 0.62),
      tunnel: at(0.7, 0.72),
      use: at(0.8, 0.85) ? 'ferry' : 'road',
      shoulder: at(0.1, 0.25),
      end_node: { type: booth ? 'toll_booth' : 'street_intersection' },
    };
  });
  return {
    edges,
    matched_points: coords.map((_, k) => ({
      type: 'matched',
      edge_index: Math.min(k, edges.length - 1),
      distance_along_edge: k < edges.length ? 0 : 1,
    })),
  };
}

async function setup(page: Page, lon = 1, departure?: string) {
  await page.clock.setFixedTime(new Date('2026-11-07T10:00:00Z'));
  await page.addInitScript(() => localStorage.setItem('auto-departure', 'off'));
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  // The road runs east along the equator to the requested destination.
  await page.route('**/route/v1/driving/**', (r) => {
    const to = Number(
      new URL(r.request().url()).pathname.split(';')[1].split(',')[0],
    );
    const count = Math.round(to * 100);
    return r.fulfill({
      json: {
        code: 'Ok',
        waypoints: [
          { location: [0, 0], distance: 0 },
          { location: [to, 0], distance: 0 },
        ],
        routes: [
          {
            distance: to * 111195,
            duration: to * 3600,
            geometry: {
              coordinates: Array.from({ length: count + 1 }, (_, i) => [
                (i / count) * to,
                0,
              ]),
            },
            legs: [],
          },
        ],
      },
    });
  });
  const state = { ...defaults(), language: 'en' as const };
  if (departure) state.departure = departure;
  state.points = [
    { name: 'Start', coord: [0, 0] },
    { name: 'Destination', coord: [0, lon] },
  ];
  await page.goto(base + encodeState(state));
  await expect(page.locator('#download')).toBeEnabled();
}

async function mockTrace(
  page: Page,
  answer: (route: Route, index: number) => Promise<void> | void = (r) =>
    r.fulfill({ json: traceAnswer(r.request().postData()!) }),
) {
  const requests: { at: number; body: string }[] = [];
  await page.route('**/trace_attributes', (r) => {
    requests.push({ at: Date.now(), body: r.request().postData()! });
    return answer(r, requests.length - 1);
  });
  return requests;
}

const legend = (page: Page) => page.locator('.route-legend');
const items = (page: Page) => legend(page).locator('.route-legend-item');

test('surface is asked only when its coloring is chosen, and the legend gives each share and translates', async ({
  page,
}) => {
  await setup(page);
  const requests = await mockTrace(page);
  await page.waitForTimeout(300);
  expect(requests).toHaveLength(0);
  await chooseColoring(page, 'surface');
  await expect.poll(() => coloringKinds(page)).toContain('unpaved');
  await expect.poll(() => coloringKinds(page)).toContain('paved');
  // About 89 km paved and 22 km gravel on a 111 km route.
  await expect(items(page)).toHaveText(['Paved80%', 'Unpaved20%']);
  expect(requests).toHaveLength(1);
  // A POST to the Valhalla server with the sent shape and attributes.
  const sent = JSON.parse(requests[0].body) as {
    filters: { attributes: string[] };
  };
  expect(sent).toMatchObject({ costing: 'auto', shape_match: 'map_snap' });
  expect(sent.filters.attributes).toContain('edge.surface');
  await setLanguage(page, 'pt');
  await expect(items(page)).toHaveText(['Asfalto80%', 'Sem asfalto20%']);
  // Units and another coloring and back reuse the answer kept.
  await chooseUnits(page, { distance: 'imperial' });
  await page.locator('#layers-toggle').click();
  await page.locator('[data-coloring="none"]').click();
  await page.keyboard.press('Escape');
  await chooseColoring(page, 'surface');
  await expect(items(page)).toHaveCount(2);
  expect(requests).toHaveLength(1);
});

test('a share rounded to 100% or 0% is shown as >99% and <1% in the legend and the printed route', async ({
  page,
}) => {
  // One 1.1 km gravel edge on a 334 km route: 0.3% of it.
  await setup(page, 3);
  await mockTrace(page, (r) =>
    r.fulfill({
      json: traceAnswer(r.request().postData()!, [0.3, 0.31]),
    }),
  );
  await chooseColoring(page, 'surface');
  await expect(items(page)).toHaveText(['Paved>99%', 'Unpaved<1%']);
  await exportAs(page, 'print-route');
  await expect(page.locator('#print-document')).toContainText(
    'Surface: paved >99%, unpaved <1%.',
  );
});

test('surface that fails without a connection loads once it returns', async ({
  page,
  context,
}) => {
  await setup(page);
  let offline = true;
  const requests = await mockTrace(page, (r) =>
    offline
      ? r.abort('internetdisconnected')
      : r.fulfill({ json: traceAnswer(r.request().postData()!) }),
  );
  await context.setOffline(true);
  await chooseColoring(page, 'surface');
  await expect(legend(page)).toHaveText(
    'No connection. The surface will load when the connection returns.',
  );
  await expect(legend(page).locator('.route-legend-retry')).toHaveCount(0);
  const asked = requests.length;
  await page.waitForTimeout(1500);
  expect(requests).toHaveLength(asked);
  offline = false;
  await context.setOffline(false);
  await expect(items(page)).toHaveCount(2);
  expect(requests).toHaveLength(asked + 1);
});

test('a failed surface says so in the legend, and Try again asks once more', async ({
  page,
}) => {
  await setup(page);
  let fail = true;
  const requests = await mockTrace(page, (r) =>
    fail
      ? r.fulfill(serverFailure)
      : r.fulfill({ json: traceAnswer(r.request().postData()!) }),
  );
  await chooseColoring(page, 'surface');
  await expect(legend(page).locator('.route-legend-status')).toHaveText(
    'Surface unavailable.',
  );
  fail = false;
  await legend(page).locator('.route-legend-retry').click();
  await expect(items(page)).toHaveText(['Paved80%', 'Unpaved20%']);
  expect(requests).toHaveLength(2);
});

test('a long route is asked in spaced pieces and a failed piece shows as unknown', async ({
  page,
}) => {
  // About 445 km: three pieces of up to 190 km.
  await setup(page, 4);
  const requests = await mockTrace(page, (r, i) =>
    i === 1
      ? r.fulfill(serverFailure)
      : r.fulfill({ json: traceAnswer(r.request().postData()!) }),
  );
  await chooseColoring(page, 'surface');
  await expect(items(page)).toHaveCount(3, { timeout: 15000 });
  expect(requests).toHaveLength(3);
  // Serialized on the routing queue, at least 1.5 s apart.
  for (let i = 1; i < requests.length; i++)
    expect(requests[i].at - requests[i - 1].at).toBeGreaterThanOrEqual(1400);
  await expect(items(page).last()).toContainText('Unknown');
});

test('editing a point asks again only for the pieces that changed', async ({
  page,
}) => {
  await setup(page, 4);
  const requests = await mockTrace(page);
  await chooseColoring(page, 'surface');
  await expect(items(page)).toHaveCount(2, { timeout: 15000 });
  expect(requests).toHaveLength(3);
  // The same road comes back: every piece is in the page-memory cache.
  await page.locator('#location-1').fill('0, 4.0000001');
  await page.locator('#location-1').press('Tab');
  await expect(legend(page)).toHaveText('Loading surface…');
  await expect(items(page)).toHaveCount(2, { timeout: 10000 });
  expect(requests).toHaveLength(3);
});

/** Within this, the queue moved on: a held request would take 30 s. */
const PROMPT = { timeout: 10000 };
/** Holds the first `/trace_attributes` request; answers the others. */
const holdTrace = (page: Page) =>
  holdRequests(
    page,
    (url) => url.endsWith('/trace_attributes'),
    (r) => r.fulfill({ json: traceAnswer(r.request().postData()!) }),
  );

test('a new route cancels the surface under way, and its late answer changes nothing', async ({
  page,
}) => {
  await setup(page);
  const trace = await holdTrace(page);
  await chooseColoring(page, 'surface');
  await expect.poll(() => trace.held.length, PROMPT).toBe(1);
  trace.hold = false;
  // A new route while the first answer is held: its request is cancelled.
  await page.locator('#location-1').fill('0, 0.5');
  await page.locator('#location-1').press('Tab');
  // Only the new route's surface: about 55 km, gravel from 33 to 55 km.
  await expect(items(page)).toHaveText(['Paved60%', 'Unpaved40%'], PROMPT);
  await expect.poll(() => trace.cancelled).toBe(1);
  // The first route's answer, arriving late, is dropped.
  await answerLate(
    trace.held[0],
    traceAnswer(trace.held[0].request().postData()!),
  );
  await page.waitForTimeout(1500);
  await expect(items(page)).toHaveText(['Paved60%', 'Unpaved40%']);
});

test('another coloring chosen while the attributes load adopts the load under way', async ({
  page,
}) => {
  await setup(page);
  const trace = await holdTrace(page);
  await chooseColoring(page, 'surface');
  await expect.poll(() => trace.held.length, PROMPT).toBe(1);
  await chooseColoring(page, 'crossings');
  // The same load, now in the words of the coloring asking.
  await expect(legend(page)).toHaveText('Loading crossings…');
  await page.waitForTimeout(1500);
  expect(trace.held).toHaveLength(1);
  expect(trace.cancelled).toBe(0);
  await trace.held[0].fulfill({
    json: traceAnswer(trace.held[0].request().postData()!),
  });
  await expect(legend(page).locator('.route-legend-focus')).toHaveCount(4);
  expect(trace.held).toHaveLength(1);
});

// Each kind keeps its swatch, name and share together; the two usual kinds
// share one line from 320 px, and a third (Unknown) wraps whole.
test('crossings share the surface request, show each kind with its count and frame them (#39)', async ({
  page,
}) => {
  await setup(page);
  const requests = await mockTrace(page);
  await chooseColoring(page, 'surface');
  await expect(items(page)).toHaveCount(2);
  await expect(legend(page)).toHaveAttribute('aria-label', 'Surface');
  await chooseColoring(page, 'crossings');
  // The same answer: no second request.
  const kinds = legend(page).locator('.route-legend-focus');
  await expect(kinds).toHaveCount(4);
  // The legend is named after the coloring it shows now.
  await expect(legend(page)).toHaveAttribute('aria-label', 'Crossings');
  expect(requests).toHaveLength(1);
  const sent = JSON.parse(requests[0].body) as {
    filters: { attributes: string[] };
  };
  expect(sent.filters.attributes).toEqual(
    expect.arrayContaining([
      'edge.bridge',
      'edge.tunnel',
      'edge.use',
      'node.type',
    ]),
  );
  await expect(kinds).toHaveText([
    /^Bridge1 · 2\.\d\s?km$/,
    /^Tunnel1 · 2\.\d\s?km$/,
    /^Ferry1 · 5\.\d\s?km$/,
    'Toll1',
  ]);
  await expect
    .poll(() => coloringKinds(page))
    .toEqual(expect.arrayContaining(['road', 'bridge', 'tunnel', 'ferry']));
  // Tunnel, ferry and toll booth are icons on the route; a bridge is not.
  await expect(page.locator('.route-mark')).toHaveCount(3);
  await setLanguage(page, 'pt');
  await expect(kinds).toHaveText([
    /^Ponte1 · 2,\d\s?km$/,
    /^Túnel1 · 2,\d\s?km$/,
    /^Balsa1 · 5,\d\s?km$/,
    'Pedágio1',
  ]);
  // A legend item frames its places on the map: the tunnel, near 0.71.
  const center = () =>
    page.evaluate(
      () =>
        (
          window as unknown as { plannerMap: { getCenter(): [number, number] } }
        ).plannerMap.getCenter()[1],
    );
  await kinds.nth(1).click();
  await expect.poll(center).toBeGreaterThan(0.6);
});

test('shoulders share the request and show only what is mapped (#50)', async ({
  page,
}) => {
  await setup(page);
  const requests = await mockTrace(page);
  await chooseColoring(page, 'shoulder');
  // About 17 km with a shoulder on a 111 km route.
  await expect(items(page)).toHaveText(['With shoulder15%', 'Not mapped85%']);
  await expect
    .poll(() => coloringKinds(page))
    .toEqual(expect.arrayContaining(['shoulder', 'road']));
  const sent = JSON.parse(requests[0].body) as {
    filters: { attributes: string[] };
  };
  expect(sent.filters.attributes).toContain('edge.shoulder');
  await setLanguage(page, 'pt');
  await expect(items(page)).toHaveText([
    'Com acostamento15%',
    'Não informado85%',
  ]);
  // Surface and Crossings reuse the same answer.
  await chooseColoring(page, 'surface');
  await expect(items(page)).toHaveCount(2);
  expect(requests).toHaveLength(1);
});

test('a route without a mapped shoulder says so, never "no shoulder" (#50)', async ({
  page,
}) => {
  await setup(page, 0.05);
  await mockTrace(page);
  await chooseColoring(page, 'shoulder');
  await expect(legend(page)).toHaveText('No shoulder mapped on this route.');
});

for (const width of [320, 430])
  for (const language of ['en', 'pt'] as const)
    test(`a route too long for the attributes says so inside the map at ${width}px in ${language} (#50)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      // About 2,200 km: more than ten pieces of 190 km.
      await setup(page, 20);
      const requests = await mockTrace(page);
      if (language === 'pt') await setLanguage(page, 'pt');
      await chooseColoring(page, 'shoulder');
      await expect(legend(page)).toHaveText(
        language === 'pt'
          ? 'Acostamentos indisponíveis para uma rota tão longa.'
          : 'Shoulders are not available for a route this long.',
      );
      expect(requests).toHaveLength(0);
      // It wraps inside the legend, left of the credits button, never past it.
      const { box, text, limit } = await legend(page).evaluate((element) => {
        const map = document.querySelector('#map')!.getBoundingClientRect();
        const status = element.querySelector('.route-legend-status')!;
        return {
          box: element.getBoundingClientRect().right,
          text: status.getBoundingClientRect().right,
          limit: map.right - 54,
        };
      });
      expect(box).toBeLessThanOrEqual(limit);
      expect(text).toBeLessThanOrEqual(box);
    });

test('a route without mapped crossings says so (#39)', async ({ page }) => {
  await setup(page, 0.15);
  await mockTrace(page);
  await chooseColoring(page, 'crossings');
  await expect(legend(page)).toHaveText('No crossing mapped on this route.');
});

for (const width of [320, 360, 390, 430])
  test(`the surface legend keeps its items whole and beside the credits at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() =>
      localStorage.setItem('route-coloring', 'surface'),
    );
    await setup(page, 4);
    // A failed piece: paved, unpaved and unknown on the map.
    await mockTrace(page, (r, i) =>
      i === 1
        ? r.fulfill(serverFailure)
        : r.fulfill({ json: traceAnswer(r.request().postData()!) }),
    );
    // The legend shows on the map once the sheet is lowered.
    await page.locator('#panel-toggle').click();
    await expect(legend(page)).not.toContainText(/Loading|Buscando/, {
      timeout: 15000,
    });
    for (const language of ['pt', 'en']) {
      await setLanguage(page, language);
      if (await page.locator('#route-panel').isVisible())
        await page.locator('#panel-toggle').click();
      // One line: the three kinds, or the summary that opens them.
      const closed = await legendLayout(page);
      expect(closed.lines).toBe(1);
      expect(closed.tallest).toBeLessThan(36);
      expect(closed.overflow).toBe(false);
      expect(closed.right).toBeLessThanOrEqual(closed.credits);
      const toggle = legend(page).locator('.route-legend-toggle');
      if (await toggle.count()) await toggle.click();
      await expect(items(page)).toHaveCount(3);
      await expect(items(page).last()).toContainText(
        language === 'pt' ? 'Sem dados' : 'Unknown',
      );
      const open = await legendLayout(page);
      expect(open.tallest).toBeLessThan(36);
      expect(open.right).toBeLessThanOrEqual(open.credits);
      if (await toggle.count()) await toggle.click();
    }
  });

// A phone held sideways: the open panel is beside the map and covers nothing.
for (const [width, height, notch] of [
  [568, 320, 0],
  [667, 375, 0],
  [844, 390, 0],
  [812, 375, 50],
] as const)
  test(`held sideways, the legend shows whole beside the open panel at ${width}x${height}${notch ? ' with a notch' : ''}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    if (notch)
      await (
        await page.context().newCDPSession(page)
      ).send('Emulation.setSafeAreaInsetsOverride', {
        insets: { left: notch, right: notch, top: 0, bottom: 21 },
      });
    // It ends in the dark, so Daylight and Attention have every kind.
    await setup(page, 1, '2026-11-07T17:30:00.000Z');
    // With its map drawn, so no notice of a missing one stands there.
    await mockBasemap(page);
    await page.reload();
    await expect(page.locator('#download')).toBeEnabled();
    await page.route('**/v1/elevation?**', (r) =>
      r.fulfill({
        json: {
          elevation: new URL(r.request().url()).searchParams
            .get('longitude')!
            .split(',')
            .map((_, i) => (i % 2 ? 600 : 400)),
        },
      }),
    );
    let answer: (r: Route) => Promise<void> = (r) => r.fulfill(serverFailure);
    await mockTrace(page, (r) => answer(r));
    /** The legend is seen whole, over nothing and under nothing. */
    const whole = async (what: string) => {
      const at = `${what} ${width}x${height}`;
      await expect(legend(page), at).toBeVisible();
      const box = await legendLayout(page);
      expect(box.inside, at).toBe(true);
      expect(box.overflow, at).toBe(false);
      expect(box.right, at).toBeLessThanOrEqual(box.credits - 8);
      expect(
        await overlapping(page, [...PLANNER_OVERLAYS, '.route-legend']),
        at,
      ).toEqual([]);
      expect(
        await legend(page).evaluate((element) => {
          const r = element.getBoundingClientRect();
          return [
            [r.left + 3, r.top + 3],
            [r.right - 3, r.top + 3],
            [r.left + 3, r.bottom - 3],
            [r.right - 3, r.bottom - 3],
          ].every(([x, y]) =>
            element.contains(document.elementFromPoint(x, y)),
          );
        }),
        at,
      ).toBe(true);
    };
    const toggle = legend(page).locator('.route-legend-toggle');
    for (const [language, font] of [
      ['en', ''],
      ['pt', 'DejaVu Sans'],
    ] as const) {
      await setLanguage(page, language);
      if (font) await drawIn(page, font);
      answer = (r) => r.fulfill(serverFailure);
      if (language === 'en') {
        await chooseColoring(page, 'surface');
        await expect(legend(page).locator('.route-legend-retry')).toBeVisible();
        await whole('a failure');
        // The first roads have no surface data.
        answer = (r) => {
          const { edges, ...rest } = traceAnswer(r.request().postData()!);
          return r.fulfill({
            json: {
              ...rest,
              edges: edges.map((edge, i) =>
                i < 5 ? { ...edge, surface: undefined } : edge,
              ),
            },
          });
        };
        await legend(page).locator('.route-legend-retry').click();
      }
      for (const [coloring, kinds] of [
        ['surface', 3],
        ['crossings', 4],
        ['daylight', 3],
        ['shoulder', 2],
        ['attention', 4],
      ] as const) {
        await chooseColoring(page, coloring);
        await expect(
          legend(page).locator('.route-legend-item, .route-legend-toggle'),
        ).not.toHaveCount(0);
        await whole(`${language} ${coloring}`);
        if (await toggle.count()) {
          await toggle.click();
          await expect(items(page)).toHaveCount(kinds);
          await whole(`${language} ${coloring}, open`);
          // The list may scroll, never what folds it.
          await expect(toggle).toBeInViewport({ ratio: 1 });
          for (const kind of await items(page).all()) {
            await kind.scrollIntoViewIfNeeded();
            await expect(kind).toBeInViewport({ ratio: 0.99 });
          }
          // Each value beside its own name or right under it, on one line.
          expect(
            await legend(page)
              .locator('.route-legend-value')
              .evaluateAll((values) =>
                values.map((value) => {
                  const own = value.getBoundingClientRect();
                  const name =
                    value.previousElementSibling!.getBoundingClientRect();
                  const beside =
                    own.left >= name.right && own.top < name.bottom;
                  const under =
                    own.left === name.left &&
                    Math.abs(own.top - name.bottom) < 1;
                  return (beside || under) && own.height < 24;
                }),
              ),
            `${language} ${coloring}`,
          ).not.toContain(false);
          await toggle.click();
        }
      }
      await chooseColoring(page, 'grade');
      await expect(legend(page).locator('.route-legend-tick')).toHaveCount(4);
      await whole(`${language} grade`);
      // Its limits stay apart, each under its own tick.
      const ticks = await legend(page)
        .locator('.route-legend-tick')
        .evaluateAll((all) =>
          all.map((tick) => {
            const { left, right } = tick.getBoundingClientRect();
            return [left, right];
          }),
        );
      for (const [i, [left]] of ticks.slice(1).entries())
        expect(left, `${language} tick ${i + 1}`).toBeGreaterThan(ticks[i][1]);
    }
    // The panel stayed open. Closed, the legend has all of the map's width,
    // and open again it has what is beside the panel.
    await expect(page.locator('#route-panel')).toBeVisible();
    await chooseColoring(page, 'crossings');
    const folded = await toggle.count();
    /** How wide the legend may be. */
    const room = () =>
      legend(page).evaluate((e) => parseFloat(e.style.maxWidth));
    const beside = await room();
    await whole('before closing');
    await page.locator('#panel-toggle').click();
    await expect(page.locator('#route-panel')).toBeHidden();
    expect(await room()).toBeGreaterThan(beside + 200);
    await whole('closed');
    await page.locator('#panel-toggle').click();
    await expect(page.locator('#route-panel')).toBeVisible();
    await expect(toggle).toHaveCount(folded);
    expect(await room()).toBe(beside);
    await whole('open again');
  });

test('upright, the open panel hides the legend and never closes for a coloring', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await mockTrace(page);
  await chooseColoring(page, 'surface');
  await expect.poll(() => coloringKinds(page)).toContain('unpaved');
  await expect(page.locator('#route-panel')).toBeVisible();
  await expect(legend(page)).toBeHidden();
  await page.locator('#panel-toggle').click();
  await expect(legend(page)).toBeVisible();
});

/** Each line of the legend and its items: one line each, inside the map. */
function legendLayout(page: Page) {
  return legend(page).evaluate((box) => {
    const outer = box.getBoundingClientRect();
    const children = [...box.children].filter(
      (c) => !c.classList.contains('sr-only'),
    );
    const lines = new Set(
      children.map((c) => Math.round(c.getBoundingClientRect().top)),
    );
    return {
      height: outer.height,
      lines: lines.size,
      count: children.length,
      // An item taller than one line of text has wrapped.
      tallest: Math.max(
        ...children.map((c) => c.getBoundingClientRect().height),
      ),
      inside: children.every((c) => {
        const r = c.getBoundingClientRect();
        return r.left >= outer.left - 0.5 && r.right <= outer.right + 0.5;
      }),
      // Content wider than the legend, or than its own item (squeezed).
      overflow:
        box.scrollWidth > box.clientWidth + 1 ||
        children.some((c) => c.scrollWidth > c.clientWidth + 1),
      right: outer.right,
      credits: document.querySelector('.map-credits')!.getBoundingClientRect()
        .left,
    };
  });
}

for (const width of [320, 360, 390, 430])
  test(`a legend never wraps: one line, or a summary that opens a list, at ${width}px (#39)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() =>
      localStorage.setItem('route-coloring', 'crossings'),
    );
    // Toll, bridge and tunnel (0.75), then the ferry too (1).
    for (const [lon, count] of [
      [0.75, 3],
      [1, 4],
    ] as const) {
      await setup(page, lon);
      await mockTrace(page);
      if (await page.locator('#route-panel').isVisible())
        await page.locator('#panel-toggle').click();
      await expect(legend(page)).toBeVisible({ timeout: 15000 });
      for (const language of ['pt', 'en']) {
        await setLanguage(page, language);
        if (await page.locator('#route-panel').isVisible())
          await page.locator('#panel-toggle').click();
        await expect(legend(page)).not.toContainText(/Loading|Buscando/);
        // Closed: one line, whatever it shows.
        const closed = await legendLayout(page);
        expect(closed.lines, `${lon} ${language}`).toBe(1);
        expect(closed.tallest).toBeLessThan(36);
        expect(closed.overflow).toBe(false);
        expect(closed.inside).toBe(true);
        expect(closed.right).toBeLessThanOrEqual(closed.credits);
        const toggle = legend(page).locator('.route-legend-toggle');
        if (!(await toggle.count())) {
          // Every kind fits on the line.
          await expect(legend(page).locator('.route-legend-item')).toHaveCount(
            count,
          );
          continue;
        }
        // Folded: one icon stands for Crossings.
        const own = toggle.locator('.route-legend-icon');
        await expect(own).toHaveCount(1);
        await expect(own).toHaveClass(/icon-crossings/);
        // It opens a list, one kind per line, then folds.
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        const open = await legendLayout(page);
        expect(open.lines).toBe(count + 1);
        expect(open.tallest).toBeLessThan(36);
        expect(open.overflow).toBe(false);
        expect(open.inside).toBe(true);
        expect(open.right).toBeLessThanOrEqual(open.credits);
        // Each kind with its own icon, the names in one column.
        const kinds = await legend(page)
          .locator('.route-legend-item > .route-legend-icon')
          .evaluateAll((marks) =>
            marks.map(
              (m) => m.getAttribute('class')!.match(/icon-([a-z]+)/)![1],
            ),
          );
        expect(kinds).toEqual(
          count === 4
            ? ['bridge', 'tunnel', 'ferry', 'toll']
            : ['bridge', 'tunnel', 'toll'],
        );
        const starts = await legend(page)
          .locator('.route-legend-item > .route-legend-icon + span')
          .evaluateAll((names) =>
            names.map((n) => n.getBoundingClientRect().left),
          );
        expect(starts).toHaveLength(count);
        expect(Math.max(...starts) - Math.min(...starts)).toBeLessThan(0.5);
        await page.mouse.click(width / 2, 200);
        await expect(
          legend(page).locator('.route-legend-toggle'),
        ).toHaveAttribute('aria-expanded', 'false');
      }
    }
  });

test('a terrain profile is levelled across tunnels and bridges (#39)', async ({
  page,
}) => {
  await setup(page);
  const requests = await mockTrace(page);
  // The terrain model reads a 900 m hill above the tunnel (0.7 to 0.72).
  let hill = 0;
  await page.route('**/v1/elevation?**', (r) => {
    const lons = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',')
      .map(Number);
    const elevation = lons.map((lon) => (lon > 0.7 && lon < 0.72 ? 900 : 100));
    hill += elevation.filter((e) => e === 900).length;
    return r.fulfill({ json: { elevation } });
  });
  await openTab(page, 'elevation');
  // Opening Elevation asks for the road attributes too, once.
  await expect.poll(() => requests.length).toBe(1);
  await expect.poll(() => hill).toBeGreaterThan(0);
  await expect(page.locator('#elevation-stats')).toBeVisible();
  // The highest point is the road, not the hill above the tunnel: once
  // the attributes arrive the profile is flat, with no climb.
  await expect(page.locator('#elevation-stats')).toContainText('100 m');
  await expect(page.locator('#elevation-stats')).not.toContainText('900');
});

test('Attention gathers steep grades and unpaved roads from the requests their colorings make, and frames each kind (#43)', async ({
  page,
}) => {
  await setup(page);
  const requests = await mockTrace(page);
  // A 300 m climb between longitudes 0.1 and 0.12 (about 2.2 km, over 8%).
  let elevationAsked = 0;
  await page.route('**/v1/elevation?**', (r) => {
    elevationAsked++;
    const lons = new URL(r.request().url()).searchParams
      .get('longitude')!
      .split(',')
      .map(Number);
    const elevation = lons.map((lon) =>
      lon <= 0.1 ? 0 : lon >= 0.12 ? 300 : ((lon - 0.1) / 0.02) * 300,
    );
    return r.fulfill({ json: { elevation } });
  });
  await page.waitForTimeout(300);
  expect(requests).toHaveLength(0);
  expect(elevationAsked).toBe(0);
  // The panel's Attention row says what it would check, and asks for nothing.
  const row = page.locator('#attention-alert');
  await expect(row).toContainText('Steep grades, unpaved roads and the dark');
  // OSRM answered (the mock), which cannot avoid unpaved roads.
  await expect(row).toContainText('This route may use unpaved roads.');
  await chooseColoring(page, 'attention');
  const kinds = legend(page).locator('.route-legend-focus');
  await expect(kinds).toHaveText([
    /^Steep grade \(8%\+\)1 · \d([.,]\d)?\s?km$/,
    /^Unpaved1 · 2\d\.\d\s?km$/,
  ]);
  await expect(legend(page)).toHaveAttribute('aria-label', 'Attention');
  expect(requests).toHaveLength(1);
  // The row then counts what was found.
  const facts = row.locator('.attention-facts > span');
  await expect(facts).toHaveText(['1 steep grade', /^2\d\.\d\s?km unpaved$/]);
  // With the surface known, the possibility gives way to what was found.
  await expect(row).not.toContainText('may use unpaved roads');
  expect(elevationAsked).toBeGreaterThan(0);
  await expect
    .poll(() => coloringKinds(page))
    .toEqual(expect.arrayContaining(['road', 'steep', 'unpaved']));
  // Without a departure there is no dark stretch, and no surface is missing.
  expect(await coloringKinds(page)).not.toContain('night');
  expect(await coloringKinds(page)).not.toContain('no-data');
  // Grade and Surface show the same data, and Attention again, with no request.
  const asked = elevationAsked;
  await chooseColoring(page, 'grade');
  await expect
    .poll(() => coloringKinds(page))
    .toEqual(expect.arrayContaining(['steep-up']));
  await chooseColoring(page, 'surface');
  await expect
    .poll(() => coloringKinds(page))
    .toEqual(expect.arrayContaining(['unpaved']));
  await chooseColoring(page, 'attention');
  await expect(kinds).toHaveCount(2);
  await page.waitForTimeout(300);
  expect(requests).toHaveLength(1);
  expect(elevationAsked).toBe(asked);
  await setLanguage(page, 'pt');
  await expect(facts).toHaveText([
    '1 inclinação forte',
    /^2\d,\d\s?km sem asfalto$/,
  ]);
  await expect(kinds).toHaveText([
    /^Inclinação forte \(8%\+\)1 · \d(,\d)?\s?km$/,
    /^Sem asfalto1 · 2\d,\d\s?km$/,
  ]);
  // A legend item frames its stretches on the map: the unpaved one.
  const center = () =>
    page.evaluate(
      () =>
        (
          window as unknown as { plannerMap: { getCenter(): [number, number] } }
        ).plannerMap.getCenter()[1],
    );
  await kinds.nth(1).click();
  await expect.poll(center).toBeGreaterThan(0.3);
  expect(await center()).toBeLessThan(0.5);
});

for (const language of ['en', 'pt'] as const) {
  const words =
    language === 'pt'
      ? {
          loading: 'Buscando pavimento…',
          failed: 'Pavimento indisponível.',
          loaded: 'Pavimento carregado.',
          offline:
            'Sem conexão. O pavimento será carregado quando a conexão voltar.',
          crossings: 'Buscando travessias…',
          none: 'Nenhuma travessia mapeada nesta rota.',
          grades: 'Inclinações não verificadas: elevação indisponível.',
        }
      : {
          loading: 'Loading surface…',
          failed: 'Surface unavailable.',
          loaded: 'Surface loaded.',
          offline:
            'No connection. The surface will load when the connection returns.',
          crossings: 'Loading crossings…',
          none: 'No crossing mapped on this route.',
          grades: 'Grades not checked: elevation unavailable.',
        };
  test(`the legend's loading, failure and end are heard once each, in ${language} (#563)`, async ({
    page,
  }) => {
    // A phone with its panel open, which hides the legend.
    await page.setViewportSize({ width: 390, height: 844 });
    await setup(page, 0.15);
    if (language === 'pt') await setLanguage(page, 'pt');
    let answer: (r: Route) => Promise<void> = (r) => r.fulfill(serverFailure);
    const held: (() => void)[] = [];
    await mockTrace(page, async (r) => {
      await new Promise<void>((resolve) => held.push(resolve));
      return answer(r);
    });
    const release = async () => {
      await expect.poll(() => held.length).toBe(1);
      held.pop()!();
    };
    await hearPage(page);
    await chooseColoring(page, 'surface');
    await heardOnce(page, words.loading);
    await release();
    await heardOnce(page, words.failed);
    answer = (r) => r.fulfill({ json: traceAnswer(r.request().postData()!) });
    await page.locator('#panel-toggle').click();
    await legend(page).locator('.route-legend-retry').click();
    await release();
    await expect(items(page)).toHaveCount(2);
    await heardOnce(page, words.loaded);
    // Drawn again as it is, it says nothing more.
    const before = await said(page);
    await page.setViewportSize({ width: 430, height: 932 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    expect(await said(page)).toEqual(before);
    // Nothing to show is a result too, with no request this time.
    await chooseColoring(page, 'crossings');
    await heardOnce(page, words.none);
    expect(await said(page)).not.toContain(words.crossings);
  });

  test(`a legend that waits for the connection is heard once, in ${language} (#563)`, async ({
    page,
    context,
  }) => {
    await setup(page);
    if (language === 'pt') await setLanguage(page, 'pt');
    let offline = true;
    await mockTrace(page, (r) =>
      offline
        ? r.abort('internetdisconnected')
        : r.fulfill({ json: traceAnswer(r.request().postData()!) }),
    );
    await hearPage(page);
    await context.setOffline(true);
    await chooseColoring(page, 'surface');
    await heardOnce(page, words.offline);
    offline = false;
    await context.setOffline(false);
    await heardOnce(page, words.loaded);
  });

  test(`Attention tells that the grades failed once the surface came, in ${language} (#563)`, async ({
    page,
  }) => {
    await setup(page);
    if (language === 'pt') await setLanguage(page, 'pt');
    await mockTrace(page);
    let fail = () => {};
    const held = new Promise<void>((resolve) => (fail = resolve));
    await page.route('**/v1/elevation?**', async (r) => {
      await held;
      await r.fulfill({ status: 500 });
    });
    await hearPage(page);
    await chooseColoring(page, 'attention');
    const loading =
      language === 'pt' ? 'Buscando elevação…' : 'Loading elevation…';
    await expect(legend(page)).toHaveText(loading);
    await page.waitForTimeout(300);
    fail();
    await expect(legend(page)).toHaveText(words.grades);
    await heardOnce(page, loading);
    await heardOnce(page, words.grades);
  });
}
