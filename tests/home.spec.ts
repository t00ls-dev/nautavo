import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { defaults, encodeState, encodeStateV1, decodeState } from '../src/core';
import { languageQuery, languages } from '../src/languages';
import { closeNetwork, previewBase, routeReady } from './app-helpers';

test('the home works without JavaScript in the language of its address and links straight to Plan in it', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    for (const [language, title] of [
      ['en-US', 'See the whole route before you leave'],
      ['pt-BR', 'Veja a rota inteira antes de sair'],
      ['es', 'Mira toda la ruta antes de salir'],
      ['fr-FR', "Voyez tout l'itinéraire avant de partir"],
      ['de-DE', 'Sieh dir die ganze Route an, bevor du losfährst'],
      ['it-IT', 'Guarda tutto il percorso prima di partire'],
      ['nl-NL', 'Bekijk de hele route voor je vertrekt'],
      ['ja-JP', '出発する前に、ルート全体を見渡す'],
      ['zh-Hans', '出发前，先看清整条路线'],
      ['zh-Hant', '出發前，先看清整條路線'],
      ['th-TH', 'เห็นทั้งเส้นทางก่อนออกเดินทาง'],
      ['ru-RU', 'Посмотрите весь маршрут до выезда'],
      ['ko-KR', '출발 전에 경로 전체를 확인하세요'],
      ['id-ID', 'Lihat seluruh rute sebelum berangkat'],
    ] as const) {
      const query = languageQuery(language);
      await page.goto(previewBase + query);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      await expect(page.locator('header .primary')).toHaveAttribute(
        'href',
        `/plan${query}`,
      );
      await expect(page.locator('#shot')).toHaveAttribute(
        'src',
        new RegExp(`/desk-plan-${language}-`),
      );
    }
  } finally {
    await context.close();
  }
});

test('the home at its bare address shows the language this device reads, as its own address does', async ({
  browser,
}) => {
  for (const [locale, language] of [
    ['pt-BR', 'pt-BR'],
    ['es-MX', 'es'],
    ['fr-CA', 'fr-FR'],
    ['de-AT', 'de-DE'],
    ['it-CH', 'it-IT'],
    ['nl-BE', 'nl-NL'],
    ['JA-jp', 'ja-JP'],
    ['zh-CN', 'zh-Hans'],
    ['zh-HK', 'zh-Hant'],
    ['TH-th', 'th-TH'],
    ['RU-ru', 'ru-RU'],
    ['KO-kr', 'ko-KR'],
    ['ID-id', 'id-ID'],
  ] as const) {
    const context = await browser.newContext({ locale });
    const page = await context.newPage();
    await closeNetwork(page);
    const seen = async (address: string) => {
      await page.goto(address);
      await expect(page.locator('#world.placed')).toHaveCount(1);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      return page.evaluate(() => [
        document.title,
        document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href,
        document.body.innerText,
        ...[...document.images].map((image) => image.alt + image.src),
      ]);
    };
    expect(await seen(previewBase)).toEqual(
      await seen(`${previewBase}?lang=${language}`),
    );
    await context.close();
  }
});

for (const [language, encode] of [
  ['pt-BR', encodeStateV1],
  ['en-US', encodeState],
] as const) {
  test(`a generated legacy route keeps its query and points in ${language}`, async ({
    page,
  }) => {
    await closeNetwork(page);
    const state = defaults();
    state.name = 'Fictional harbor route';
    state.points = [
      { name: 'Station', coord: [39, -32] },
      { name: 'Lighthouse', coord: [39.01, -31.98] },
    ];
    const query = `?lang=${language}&example=1`;
    const plans: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (request.isNavigationRequest() && url.pathname === '/plan')
        plans.push(url.search);
    });
    await page.goto(previewBase + query + encode(state));
    await routeReady(page);
    expect(plans).toEqual([query]);
    expect(decodeState(new URL(page.url()).hash)).toMatchObject({
      name: state.name,
      points: state.points,
    });
  });
}

for (const [query, carried] of [
  ['?ref=a%20b', '?ref=a%20b'],
  ['?ref=a%20b&lang=en-US', '?lang=en-US&ref=a%20b'],
  ['?lang=pt&ref=a', '?ref=a'],
])
  test(`the links of home opened at "${query}" keep its parameters`, async ({
    page,
  }) => {
    await closeNetwork(page);
    await page.goto(previewBase + query);
    await expect(page.locator('#world.placed')).toHaveCount(1);
    // Not those to a part of this page.
    const links = await page.evaluate(() =>
      [...document.links]
        .filter((a) => a.origin === location.origin && a.pathname !== '/')
        .map((a) => a.search),
    );
    expect(links.length).toBeGreaterThan(5);
    expect([...new Set(links)]).toEqual([carried]);
  });

for (const width of [320, 360, 390, 430, 1440]) {
  for (const language of languages) {
    test(`home fits at ${width}px in ${language} and loads only its own files`, async ({
      page,
    }) => {
      await closeNetwork(page);
      await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
      const errors: string[] = [];
      const requests: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('request', (request) => requests.push(request.url()));
      await page.goto(`${previewBase}?lang=${language}`);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://nautavo.com/${languageQuery(language)}`,
      );
      for (const tab of ['plan', 'grade', 'weather', 'surface']) {
        await page.locator(`#tab-${tab}`).click();
        await expect
          .poll(() =>
            page.locator('#shot').evaluate((element) => {
              const image = element as HTMLImageElement;
              return [image.currentSrc, image.naturalWidth];
            }),
          )
          .toEqual([
            expect.stringMatching(
              new RegExp(
                `/${width < 760 ? 'phone' : 'desk'}-${tab}-${language}[-.]`,
              ),
            ),
            width < 760 ? 750 : 2080,
          ]);
      }
      const dimensions = () =>
        page.evaluate(() => document.documentElement.scrollWidth);
      expect(await dimensions()).toBe(width);
      const marker = await page
        .locator('#screen circle')
        .evaluate((element) => {
          const circle = element as SVGCircleElement;
          const [x, y] = [circle.cx.baseVal.value, circle.cy.baseVal.value];
          const center = new DOMPoint(x, y).matrixTransform(
            circle.getScreenCTM()!,
          );
          const screen = circle.ownerSVGElement!.getBoundingClientRect();
          return (center.y - screen.top) / screen.height;
        });
      expect(marker).toBeGreaterThan(0.6);
      expect(marker).toBeLessThan(0.75);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
      await page.waitForFunction(
        () => document.documentElement.scrollWidth <= innerWidth,
      );
      if (width === 390 || width === 1440) {
        await page.evaluate(() =>
          document.documentElement.style.removeProperty('font-size'),
        );
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations).toEqual([]);
      }
      const origin = new URL(previewBase).origin;
      expect(requests.every((url) => new URL(url).origin === origin)).toBe(
        true,
      );
      expect(
        requests.filter((url) =>
          /\/assets\/(?:app-|maplibre)|\/api\//.test(url),
        ),
      ).toEqual([]);
      expect(errors).toEqual([]);
      if (width === 390 || width === 1440) {
        await page.locator('header .primary').click();
        await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
      }
    });
  }
}
