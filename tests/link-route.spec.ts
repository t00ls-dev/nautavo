import { expect, test, type Page, type Route } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { defaults, encodeState, type State } from '../src/core';
import {
  answerLate,
  closeNetwork,
  gpxPoints,
  holdRequests,
  openArea,
  pauseClock,
  previewBase,
  requestsTo,
  routeReady,
  ROUTERS,
  valhallaAnswer,
} from './app-helpers';
import {
  EDITED,
  exported,
  fields,
  NAME,
  putSaved,
  SAVED_ROAD,
} from './kept-route';

// The route of a link is asked for at once (docs/NETWORK.md), and nothing else
// is: edits, Undo, Redo, Back and Forward wait 900 ms for the next one, and a
// route that came whole is never asked for. The page's clock is stopped where
// a wait is measured, so none is this computer's.

/** Short enough for no comparison with a route by unpaved roads. */
const ANSWER = { distance: 8000, duration: 600 };
const LINK = `${previewBase}plan${encodeState(EDITED)}`;
/** Another link, whose points are its own. */
const other = (name: string, south: number): State => ({
  ...defaults(),
  name,
  points: [
    { name: `${name} start`, coord: [-22.91 - south, -43.21] },
    { name: `${name} end`, coord: [-22.95 - south, -43.25] },
  ],
});
const names = (state: State) => state.points.map(({ name }) => name);
const status = (page: Page) => page.locator('#status');
/** Follows a link to a route in the open page. */
const follow = (page: Page, state: State) =>
  page.evaluate((hash) => (location.hash = hash), encodeState(state));

/** Keeps the routers' answers while `hold` is on. */
const heldRouters = (page: Page) =>
  holdRequests(
    page,
    (url) => ROUTERS.test(url),
    (r) => r.fulfill({ json: valhallaAnswer(r.request().url(), ANSWER) }),
  );
/** Answers late what was asked for the link: another length, never shown. */
const answerLink = ([link]: Route[]) =>
  answerLate(link, valhallaAnswer(link.request().url(), { distance: 99_000 }));

test('a page opened by a route link asks for its route at once, one time', async ({
  page,
}) => {
  await closeNetwork(page, ANSWER);
  const asked = requestsTo(page, ROUTERS);
  await page.clock.install({ time: new Date('2026-11-07T10:10:00Z') });
  await page.clock.pauseAt(new Date('2026-11-07T10:10:01Z'));
  await page.goto(LINK);
  await expect.poll(() => fields(page)).toEqual(names(EDITED));
  // The queue's own turn, which is a timer of no time.
  await page.clock.runFor(50);
  await expect.poll(() => asked.length).toBe(1);
  await expect(status(page)).toHaveText('Route ready.');
  await page.clock.runFor(5000);
  expect(asked).toHaveLength(1);
});

/** The app with a link's route on screen, its clock stopped past the 1.5 s
 * between two routing starts. */
async function stopped(page: Page) {
  await closeNetwork(page, ANSWER);
  await page.clock.install();
  await page.goto(LINK);
  await routeReady(page);
  await pauseClock(page);
  await page.clock.runFor(5000);
  return requestsTo(page, ROUTERS);
}

test('a route link opened in the page asks for its route at once, one time', async ({
  page,
}) => {
  const asked = await stopped(page);
  const next = other('Next', 0);
  await follow(page, next);
  await expect.poll(() => fields(page)).toEqual(names(next));
  await page.clock.runFor(50);
  await expect.poll(() => asked.length).toBe(1);
  await expect(status(page)).toHaveText('Route ready.');
  await page.clock.runFor(5000);
  expect(asked).toHaveLength(1);
});

test("an edit right after a link cancels its request and waits as any edit, and the link's late answer changes nothing", async ({
  page,
}) => {
  await stopped(page);
  const router = await heldRouters(page);
  await follow(page, other('Next', 0));
  await page.clock.runFor(50);
  await expect.poll(() => router.held.length).toBe(1);
  await page.clock.runFor(2000);
  await page.locator('#reverse').click();
  await expect.poll(() => router.cancelled).toBe(1);
  await page.clock.runFor(850);
  await expect(status(page)).toHaveText('Updating…');
  expect(router.held).toHaveLength(1);
  await page.clock.runFor(100);
  await expect.poll(() => router.held.length).toBe(2);
  await router.held[1].fulfill({
    json: valhallaAnswer(router.held[1].request().url(), ANSWER),
  });
  await expect(status(page)).toHaveText('Route ready.');
  await expect(page.locator('#summary')).toContainText('8 km');
  await answerLink(router.held);
  await page.clock.runFor(5000);
  await expect(page.locator('#summary')).toContainText('8 km');
  expect(router.held).toHaveLength(2);
});

test('edits, Undo, Redo, Back and Forward wait 900 ms, or show the route they had', async ({
  page,
}) => {
  const asked = await stopped(page);
  /** What `act` changes waits 900 ms, and then asks `requests` times. */
  const waits = async (act: () => Promise<unknown>, requests: number) => {
    const before = asked.length;
    await act();
    await expect(status(page)).toHaveText(/^(Updating…|Change undone\.)$/);
    await page.clock.runFor(850);
    await expect(page.locator('#download')).toBeDisabled();
    expect(asked).toHaveLength(before);
    await page.clock.runFor(100);
    await expect(page.locator('#download')).toBeEnabled();
    await page.clock.runFor(5000);
    expect(asked).toHaveLength(before + requests);
  };
  await waits(() => page.locator('#reverse').click(), 1);
  // As a place found or a favorite chosen in a point's field.
  await waits(async () => {
    await page.locator('#location-0').fill('-22.925, -43.235');
    await page.locator('#location-0').press('Tab');
  }, 1);
  // A step with its route shows it at once.
  for (const step of ['#undo', '#redo']) {
    await page.locator(step).click();
    await expect(page.locator('#download')).toBeEnabled();
  }
  // Typed text is undone first, with no route on screen: known by then.
  await waits(async () => {
    await page.locator('#location-0').fill('Somewhere');
    await page.locator('#undo').click();
  }, 0);
  const edited = await fields(page);
  const next = other('Next', 0);
  await follow(page, next);
  await page.clock.runFor(1000);
  await expect(status(page)).toHaveText('Route ready.');
  await page.clock.runFor(5000);
  expect(asked).toHaveLength(3);
  // Both routes are known by then, so nothing is asked for them again.
  await waits(() => page.goBack(), 0);
  expect(await fields(page)).toEqual(edited);
  await waits(() => page.goForward(), 0);
  expect(await fields(page)).toEqual(names(next));
});

for (const way of ['a saved route', 'an imported track'] as const)
  test(`${way} opened while a link's route is asked for keeps its own course, and nothing is asked for it`, async ({
    page,
  }) => {
    await closeNetwork(page, ANSWER);
    if (way === 'a saved route') await putSaved(page);
    await page.goto('about:blank');
    const router = await heldRouters(page);
    await page.goto(LINK);
    await expect.poll(() => router.held.length).toBe(1);
    let course: number[][] = SAVED_ROAD;
    if (way === 'a saved route') {
      await openArea(page, 'saved');
      await page
        .getByRole('button', { name: `Open saved route: ${NAME}`, exact: true })
        .click();
      await page.locator('#replace-confirm').click();
      await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
    } else {
      course = gpxPoints(await readFile('docs/example.gpx', 'utf8'));
      await page.locator('#import').setInputFiles('docs/example.gpx');
    }
    await routeReady(page);
    await expect.poll(() => router.cancelled).toBe(1);
    await answerLink(router.held);
    await page.waitForTimeout(1500);
    // The name `exported` looks for in the file's own.
    await page.locator('#route-name').fill(NAME);
    expect((await exported(page, 'gpx')).flat()).toEqual(course);
    expect(router.held).toHaveLength(1);
  });

test('a link opened without a connection is asked for once when it returns', async ({
  page,
  context,
}) => {
  await closeNetwork(page, ANSWER);
  await page.goto(LINK);
  await routeReady(page);
  const asked = requestsTo(page, ROUTERS);
  // What a test answers comes without a connection too.
  const lost = (r: Route) => r.abort('internetdisconnected');
  await page.route(ROUTERS, lost);
  await context.setOffline(true);
  await follow(page, other('Next', 0));
  await expect(status(page)).toHaveText(
    'No connection. The route will be calculated when the connection returns.',
    { timeout: 15_000 },
  );
  const before = asked.length;
  await page.unroute(ROUTERS, lost);
  await context.setOffline(false);
  await routeReady(page);
  await page.waitForTimeout(2000);
  expect(asked).toHaveLength(before + 1);
});
