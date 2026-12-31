import {
  test,
  expect,
  type BrowserContext,
  type Page,
  type Request,
} from '@playwright/test';
import {
  closeDevices,
  device,
  mockTurnstile,
  releaseCheck,
  renderedChecks,
} from './account-browser';
import {
  count,
  env,
  lastCode,
  passCodeWait,
  resetAccounts,
  sent,
  startAccounts,
  stopAccounts,
  turnstileForms,
  usePreview,
} from './account-harness';
import {
  base,
  devBase,
  geocodeRoute,
  mockRouting,
  openArea,
  osrmAnswer,
  pagePaths,
  parisRegion,
  previewBase,
  routeReady,
  serverFailure,
  taken,
  twoPointLink,
} from './app-helpers';
import { mockBasemap } from './map-helpers';

// The development mode (src/dev-mode.ts) in a build for the preview, beside
// the site's own build, which has nothing of it.

test.beforeAll(startAccounts);
test.afterAll(stopAccounts);
test.beforeEach(async ({ context }) => {
  await resetAccounts();
  await context.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(context);
});
test.afterEach(closeDevices);

const WIDTHS = [320, 360, 390, 430, 1280];

test('every page of the preview has its icons and is not indexed', async ({
  page,
}) => {
  for (const path of pagePaths) {
    const answer = await page.request.get(devBase + path);
    expect(answer.headers()['x-robots-tag'], path).toBe('noindex');
    const icons = (await answer.text()).match(
      /\/assets\/icon[\w-]+\.(svg|png)/g,
    )!;
    expect(icons.length, path).toBeGreaterThan(2);
    for (const icon of icons) expect(icon).toContain('icon-dev-midnight');
  }
  // Installed, it has the site's name: only the icons of its manifest differ.
  const manifest = async (site: string) =>
    (await page.request.get(`${site}manifest.webmanifest`)).text();
  const dev = await manifest(devBase);
  const rest = (text: string) => text.replace(/\/assets\/[^"]+/g, '');
  expect(rest(dev)).toBe(rest(await manifest(previewBase)));
  expect(dev).toContain('"short_name": "Nautavo"');
  const icons = dev.match(/\/assets\/[^"]+/g)!;
  expect(icons).toHaveLength(4);
  for (const src of icons) {
    expect(src).toContain('dev-midnight');
    expect((await page.request.get(new URL(src, devBase).href)).ok()).toBe(
      true,
    );
  }
});

test("the titles are the site's on every page, through languages and areas", async ({
  context,
}) => {
  const [site, dev] = [await context.newPage(), await context.newPage()];
  const same = async (label: string) => {
    const title = await site.title();
    expect(title, label).toMatch(/Nautavo/);
    await expect(dev, label).toHaveTitle(title);
    return title;
  };
  for (const path of [...pagePaths, 'no-such-page']) {
    const titles: string[] = [];
    for (const language of ['en-US', 'pt-BR']) {
      for (const [page, base] of [
        [site, previewBase],
        [dev, devBase],
      ] as const) {
        await page.goto(`${base}${path}?lang=${language}`);
        await taken(page);
        await expect(page.locator('html')).toHaveAttribute(
          'lang',
          language === 'pt-BR' ? 'pt-BR' : 'en-US',
        );
      }
      titles.push(await same(`/${path} ${language}`));
    }
    expect(titles[0], path).not.toBe(titles[1]);
  }
  // Within the app: each area, then the language changed in Settings.
  for (const [page, base] of [
    [site, previewBase],
    [dev, devBase],
  ] as const)
    await page.goto(`${base}plan?lang=en-US`);
  for (const language of ['pt-BR', 'en-US']) {
    for (const page of [site, dev]) {
      await openArea(page, 'settings');
      await page.locator('#language').selectOption(language);
    }
    await same(`settings ${language}`);
    for (const area of ['help', 'changelog', 'saved', 'plan'] as const) {
      for (const page of [site, dev]) await openArea(page, area);
      await same(`${area} ${language}`);
    }
  }
});

test("the site's own build has nothing of the development mode", async ({
  page,
}) => {
  const loaded: string[] = [];
  page.on('response', (response) => loaded.push(response.url()));
  await page.goto(`${previewBase}plan`);
  await openArea(page, 'settings');
  await expect(page.locator('#backup-title')).toBeVisible();
  await expect(
    page.locator('#settings-services, #services-status, #settings-development'),
  ).toHaveCount(0);
  await expect(page).toHaveTitle(/^Nautavo: /);
  expect(
    loaded.filter((url) => /dev-(midnight|settings|mode)/.test(url)),
  ).toEqual([]);
});

/** Every box of the header in view, with its words: what a person sees and
 * hears there, but for the icon's colors. Saved, My account and Settings show
 * it at their own head. */
const headerOf = (page: Page) =>
  page.evaluate(() => {
    const brand = [...document.querySelectorAll('.brand')].find((e) => {
      const { x, y, width, height } = e.getBoundingClientRect();
      return e.contains(
        document.elementFromPoint(x + width / 2, y + height / 2),
      );
    });
    if (!brand) return null;
    const header = brand.closest('header') ?? brand.parentElement!;
    return [header, ...header.querySelectorAll('*')].map((e) => {
      const { x, y, width, height } = e.getBoundingClientRect();
      const words = e.children.length ? '' : e.textContent;
      return `${e.tagName} ${e.getAttribute('aria-label')} ${words} ${[x, y, width, height].join()}`;
    });
  });

test("the header is the site's at every width, but for its icon", async ({
  context,
}) => {
  const [site, dev] = [await context.newPage(), await context.newPage()];
  const both = [site, dev];
  const sizes = [
    // Phones to wide desktop, and each side of the header's breakpoints.
    ...[
      320, 339, 340, 360, 390, 430, 479, 480, 599, 600, 768, 1024, 1280, 1920,
    ].map((width) => ({ width, height: 800 })),
    { width: 568, height: 320 },
    { width: 844, height: 390 },
  ];
  const compare = async (name: string) => {
    for (const size of sizes) {
      await Promise.all(both.map((page) => page.setViewportSize(size)));
      const label = `${name} ${size.width} x ${size.height} px`;
      await expect
        .poll(async () => {
          const header = await headerOf(site);
          return (
            header !== null &&
            JSON.stringify(await headerOf(dev)) === JSON.stringify(header)
          );
        }, label)
        .toBe(true);
    }
  };
  for (const path of ['help', 'privacy', 'changelog', 'no-such-page', 'plan']) {
    await Promise.all([
      site.goto(`${previewBase}${path}?lang=pt-BR`),
      dev.goto(`${devBase}${path}?lang=pt-BR`),
    ]);
    await compare(`/${path}`);
  }
  // This build of the site has no account, so not that area.
  for (const area of ['saved', 'settings'] as const) {
    for (const page of both) await openArea(page, area);
    await compare(area);
  }
  // The icon is the one difference.
  const icon = (page: Page) =>
    page.locator('img.brand-icon').first().getAttribute('src');
  expect(await icon(site)).toMatch(/\/icon-[^/]+\.svg$/);
  expect(await icon(dev)).toMatch(/\/icon-dev-midnight-[^/]+\.svg$/);
});

test('Settings ends with Services and Development, in both languages', async ({
  page,
}) => {
  await page.goto(`${devBase}plan`);
  await openArea(page, 'settings');
  const titles = page.locator('#settings-area .settings-section > h2');
  for (const [language, expected] of [
    ['pt-BR', ['Backup', 'Serviços', 'Desenvolvimento']],
    ['en-US', ['Backup', 'Services', 'Development']],
  ] as const) {
    await page.locator('#language').selectOption(language);
    await expect
      .poll(async () => (await titles.allTextContents()).slice(-3))
      .toEqual(expected);
  }
  await expect(page.locator('.service-group')).toHaveCount(4);
});

test('Services count a usage limit down when Settings opened before their code came', async ({
  page,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/dev-settings-[^/]*\.js$/, async (r) => {
    await held;
    await r.continue();
  });
  await page.route('https://api.open-meteo.com/**', (r) =>
    r.fulfill({
      status: 429,
      headers: {
        'Retry-After': '60',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Expose-Headers': 'Retry-After',
      },
    }),
  );
  await mockRouting(page);
  await page.goto(devBase + new URL(twoPointLink()).hash);
  await routeReady(page);
  await openArea(page, 'settings');
  await expect(page.locator('#settings-services')).toHaveCount(0);
  release();
  const status = page
    .locator('.service-group')
    .nth(2)
    .locator('summary .service-status');
  await expect(status).toHaveText(/^Limit · \d+\ss$/);
  // Several seconds: a late result of another service refreshes them once.
  const left = async () => parseInt((await status.textContent())!.slice(8));
  const first = await left();
  await expect.poll(left).toBeLessThan(first - 2);
});

test('Settings shows the build loaded and a choice kept on this browser, off at first', async ({
  page,
}) => {
  await page.goto(`${devBase}plan`);
  await openArea(page, 'settings');
  const build = page.locator('#dev-build');
  await expect(build).toHaveText(
    /^[0-9a-f]{7,}(-dirty)?-\d{8}T\d{6}Z-[0-9a-f]{6}$/,
  );
  const id = await build.textContent();
  const choice = page.locator('#show-turnstile');
  await expect(choice).not.toBeChecked();
  await page.locator('label:has(#show-turnstile)').click();
  await expect(choice).toBeChecked();
  await page.reload();
  await openArea(page, 'settings');
  await expect(choice).toBeChecked();
  await expect(build).toHaveText(id!);

  const section = page.locator('section:has(> #settings-development)');
  for (const [language, title, label] of [
    ['en-US', 'Development', 'Show Turnstile while it checks'],
    ['pt-BR', 'Desenvolvimento', 'Mostrar o Turnstile na verificação'],
  ]) {
    await page.locator('#language').selectOption(language);
    await expect(page.locator('#settings-development')).toHaveText(title);
    await expect(page.locator('label:has(#show-turnstile)')).toHaveText(label);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      expect(
        await section.evaluate((e) => {
          const room = e.getBoundingClientRect();
          return [...e.querySelectorAll('*')].every((child) => {
            const box = child.getBoundingClientRect();
            return (
              (!box.width ||
                (box.left >= room.left - 0.5 &&
                  box.right <= room.right + 0.5)) &&
              (child.classList.contains('sr-only') ||
                child.tagName === 'INPUT' ||
                child.scrollWidth <= child.clientWidth + 1 ||
                getComputedStyle(child).display === 'inline')
            );
          });
        }),
        `${language} ${width} px`,
      ).toBe(true);
    }
  }
  await page.locator('label:has(#show-turnstile)').click();
  expect(
    await page.evaluate(() => localStorage.getItem('show-turnstile')),
  ).toBeNull();
});

/** The room between `above` and the button under the check. */
const roomOver = (page: Page, above: string, button: string) =>
  page.evaluate(
    ([above, button]) =>
      document.querySelector(button)!.getBoundingClientRect().top -
      document.querySelector(above)!.getBoundingClientRect().bottom,
    [above, button],
  );

// Every place that checks: the first code, a new code and the deletion's. The
// site and the development mode show the widget only when it asks something;
// the choice in Settings shows it whenever it checks. Nothing else changes.
for (const { name, site, chosen } of [
  { name: 'on the site', site: base, chosen: false },
  { name: 'in the development mode', site: devBase, chosen: false },
  { name: 'in the development mode, chosen', site: devBase, chosen: true },
])
  for (const challenge of [false, true])
    test(`Turnstile ${challenge ? 'asking something' : 'checking by itself'} ${name} ${challenge || chosen ? 'shows' : 'stays out of view'}, for every code`, async ({
      browser,
    }) => {
      const page = await device(browser, {
        site,
        viewport: { width: 390, height: 664 },
        beforeReload: (page) =>
          void mockTurnstile(page, undefined, { challenge, hold: !challenge }),
      });
      await page.clock.install();
      // The Worker in the page's mode, as the profile gives it to both.
      if (site === devBase) usePreview();
      if (chosen) {
        await openArea(page, 'settings');
        await page.locator('label:has(#show-turnstile)').click();
      }
      const notice = page.locator('.snackbar-message');
      /**
       * The check at work in `container`, then passed, until the page says
       * its code was sent. The last code's notice is gone before the pass, so
       * the one read is of this answer, which empties the code's field.
       */
      const passes = async (
        container: string,
        above: string,
        button: string,
        gap: number,
      ) => {
        const widget = page.locator(`${container} .turnstile-stub`);
        await expect(widget).toHaveAttribute('data-state', 'verifying');
        await expect(widget).toBeVisible({ visible: challenge || chosen });
        if (challenge || chosen) await expect(widget).toBeInViewport();
        // Out of view it takes no room in the form.
        else expect(await roomOver(page, above, button)).toBe(gap);
        const codes = sent.length;
        await expect(notice).toHaveCount(0);
        if (challenge) await widget.getByRole('button').click();
        else await releaseCheck(page);
        await expect(notice).toHaveText('Code sent.');
        expect(sent).toHaveLength(codes + 1);
      };
      await openArea(page, 'account');
      await page.locator('#account-email').fill('ana@example.com');
      await page.locator('#account-send').click();
      await expect(page.locator('#account-send')).toHaveText(
        'Wait for the check…',
      );
      // Shown or not, nothing is sent before the check passes.
      expect(sent).toHaveLength(0);
      await passes(
        '#account-out-check',
        '#account-email-step .settings-card',
        '#account-send',
        12,
      );
      await expect(page.locator('#account-code-step')).toBeVisible();
      expect(sent).toHaveLength(1);

      // Another code at once in the development mode, and a minute later on
      // the site.
      const resend = page.locator('#account-resend');
      if (site === devBase) await expect(resend).toHaveText('New code');
      else {
        await expect(resend).toHaveText(/^New code in \d+s$/);
        await passCodeWait();
        await page.clock.fastForward(61_000);
      }
      await expect(resend).not.toHaveAttribute('aria-disabled');
      // What was typed of the first code goes as the new one comes.
      const otp = page.locator('#account-otp');
      await otp.fill(lastCode().slice(0, 5));
      await resend.click();
      await passes(
        '#account-code-check',
        '#account-code-step .code-field',
        '#account-resend',
        12,
      );
      await expect(otp).toHaveValue('');
      await otp.fill(lastCode());
      await expect(page.locator('#account-in')).toBeVisible();

      // The deletion's code, then a new one, from this address's fourth code
      // on: its limit, only on the site, starts over.
      await env.DB.prepare('DELETE FROM rate_limit').run();
      await page.locator('#account-delete').click();
      await page.locator('#account-delete-next').click();
      const deletionOtp = page.locator('#account-delete-otp');
      for (const [check, above, button] of [
        ['#account-delete-check', '.delete-address', '#account-delete-send'],
        [
          '#account-delete-resend-check',
          '#account-delete-3 .code-field',
          '#account-delete-resend',
        ],
      ]) {
        // The deletion's codes too wait a minute only on the site.
        if (button === '#account-delete-resend') {
          if (site === devBase)
            await expect(page.locator(button)).toHaveText('Send a new code');
          else {
            await expect(page.locator(button)).toHaveText(/^New code in \d+s$/);
            await passCodeWait();
            await page.clock.fastForward(61_000);
          }
        }
        const room = await roomOver(page, above, button);
        await page.locator(button).click();
        await passes(check, above, button, room);
        await expect(page.locator('#account-delete-3')).toBeVisible();
        // The check goes as its code is sent.
        await expect(
          page.locator('#account-delete-dialog .turnstile-stub'),
        ).toHaveCount(0);
        await expect(deletionOtp).toHaveValue('');
        await deletionOtp.fill(lastCode().slice(0, 5));
      }
      await deletionOtp.fill(lastCode());
      await expect(page.locator('#account-delete-4')).toBeVisible();
      expect(await count('user')).toBe(1);
      await page.locator('#account-delete-word').fill('DELETE');
      await page.locator('#account-delete-confirm').click();
      await expect(page.locator('#account-delete-done')).toBeVisible();
      expect(await count('user')).toBe(0);

      // One pass a code, each validated by the Worker; when each check runs
      // is the same, and only how it shows differs.
      expect(turnstileForms).toHaveLength(4);
      const appearance = chosen ? 'always' : 'interaction-only';
      expect((await renderedChecks(page)).slice(0, 4)).toEqual([
        ['render', appearance],
        ['execute', appearance],
        ['execute', appearance],
        ['execute', appearance],
      ]);
    });

test('a pass the Worker refuses sends no code, with the check in view too', async ({
  browser,
}) => {
  const page = await device(browser, {
    site: devBase,
    beforeReload: (page) => void mockTurnstile(page, 'forged'),
  });
  await openArea(page, 'settings');
  await page.locator('label:has(#show-turnstile)').click();
  await page.locator('#nav-account').click();
  await page.locator('#account-email').fill('ana@example.com');
  await page.locator('#account-send').click();
  await expect.poll(() => turnstileForms.length).toBe(1);
  await expect(page.locator('#account-code-step')).toBeHidden();
  expect(sent).toHaveLength(0);
});

/** The requests a person planning a route makes, with the cookies of each. */
async function plannedRoute(context: BrowserContext, site: string) {
  const requests: Request[] = [];
  context.on('request', (request) => requests.push(request));
  const page = await context.newPage();
  await page.route('**/api/region', (r) => r.fulfill({ json: parisRegion }));
  // Valhalla fails, so OSRM routes; the search's proxy itself fails, so
  // Nominatim is asked directly, as another server.
  await page.route('**/api/valhalla/**', (r) => r.fulfill(serverFailure));
  await page.route('**/api/osrm/**', (r) =>
    r.fulfill({ json: osrmAnswer(r.request().url()) }),
  );
  await page.route(geocodeRoute('search'), (r) => r.fulfill({ status: 500 }));
  await page.route('https://nominatim.openstreetmap.org/**', (r) =>
    r.fulfill({
      json: [{ display_name: 'Grumari', lat: '-23.05', lon: '-43.53' }],
    }),
  );
  const asked = (part: string) =>
    expect
      .poll(() => requests.some((r) => r.url().includes(part)), part)
      .toBe(true);
  await page.goto(`${site}plan`);
  await taken(page);
  await asked('/api/region');
  await page.locator('#location-0').fill('-22.93, -43.24');
  await page.locator('#location-0').press('Enter');
  await page.locator('#location-1').fill('Grumari');
  await page.locator('#location-1').press('Enter');
  await page.locator('#suggestions-1 .suggestion-place').click();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  for (const [layer, tiles] of [
    ['Topographic', '/api/terrain/'],
    ['Satellite', 'tiles.maps.eox.at'],
  ]) {
    await page.locator('#layers-toggle').click();
    await page.getByRole('menuitemradio', { name: layer, exact: true }).click();
    await asked(tiles);
  }
  return {
    page,
    cookies: async () =>
      Promise.all(
        requests
          .filter((r) => /^http/.test(r.url()))
          .map(async (r) => ({
            url: r.url(),
            cookie: (await r.allHeaders()).cookie ?? '',
          })),
      ),
  };
}

for (const [name, site] of [
  ['preview', devBase],
  ['site', previewBase],
] as const)
  test(`the ${name}'s requests carry cookies to its own address alone`, async ({
    context,
  }) => {
    await context.addCookies([
      { name: 'CF_Authorization', value: 'access', url: site },
      // The session of an account goes to the API only.
      { name: 'session', value: 's', domain: '127.0.0.1', path: '/api' },
      // Cookies of their own the other servers could have set.
      ...[
        'https://nominatim.openstreetmap.org',
        'https://tiles.maps.eox.at',
      ].map((url) => ({
        name: 'theirs',
        value: 'x',
        url,
        secure: true,
        sameSite: 'None' as const,
      })),
    ]);
    const { page, cookies } = await plannedRoute(context, site);
    const seen = await cookies();
    const to = (part: string) => {
      const found = seen.filter((r) => r.url.includes(part));
      expect(found.length, part).toBeGreaterThan(0);
      return found;
    };
    const dev = site === devBase;
    for (const api of ['region', 'valhalla', 'osrm', 'geocode'])
      for (const { url, cookie } of to(`${site}api/${api}`))
        expect(cookie, url).toBe(
          dev ? 'session=s; CF_Authorization=access' : '',
        );
    // The page's files and the map's terrain go as the browser and MapLibre
    // send them on every build.
    for (const { url, cookie } of [
      ...to(`${site}assets/`),
      ...to('/api/terrain/'),
    ])
      expect(cookie, url).toContain('CF_Authorization=access');
    const outside = seen.filter((r) => !r.url.startsWith(site));
    for (const part of ['nominatim.openstreetmap.org', 'eox.at', 'openfreemap'])
      expect(
        outside.some((r) => r.url.includes(part)),
        part,
      ).toBe(true);
    for (const { url, cookie } of outside) expect(cookie, url).toBe('');
    // Those servers' cookies were there to send: one asked for them gets its
    // own, and still none of the site's.
    const control = 'https://nominatim.openstreetmap.org/control';
    const request = page.waitForRequest(control);
    await page.evaluate(
      (url) =>
        void fetch(url, { credentials: 'include', mode: 'no-cors' }).catch(
          () => undefined,
        ),
      control,
    );
    expect((await (await request).allHeaders()).cookie).toBe('theirs=x');
    expect(
      await page.locator('link[rel=manifest]').getAttribute('crossorigin'),
    ).toBe(dev ? 'use-credentials' : null);
  });
