import { test, expect, type Locator, type Page } from '@playwright/test';
import {
  NO_INSETS,
  base,
  behindMore,
  coveredControls,
  mockRouting,
  openArea,
  pagePaths,
  reachedControls,
  safeArea,
  separatePages,
  setLanguage,
  tapMore,
  twoPointLink,
  watchBehindMore,
} from './app-helpers';
import { mockTurnstile } from './account-browser';
import { languages, type Language } from '../src/languages';
import { mapIdle, mockBasemap } from './map-helpers';

/** What the navigation calls the app's areas, in its order. */
const PLACES: Record<Language, string[]> = {
  'en-US': ['Plan', 'Saved', 'My account', 'Settings'],
  'pt-BR': ['Planejar', 'Salvos', 'Minha conta', 'Ajustes'],
  es: ['Planificar', 'Guardados', 'Mi cuenta', 'Ajustes'],
  'fr-FR': ['Planifier', 'Enregistrés', 'Mon compte', 'Réglages'],
  'de-DE': ['Planen', 'Gespeichert', 'Mein Konto', 'Einstellungen'],
  'it-IT': ['Pianifica', 'Salvati', 'Account', 'Impostazioni'],
  'nl-NL': ['Plannen', 'Opgeslagen', 'Mijn account', 'Instellingen'],
  'ja-JP': ['計画', '保存済み', 'アカウント', '設定'],
  'zh-Hans': ['规划', '已保存', '我的账户', '设置'],
  'zh-Hant': ['規劃', '已儲存', '我的帳號', '設定'],
  'th-TH': ['วางแผน', 'ที่บันทึกไว้', 'บัญชีของฉัน', 'การตั้งค่า'],
  'ru-RU': ['Маршрут', 'Сохранённое', 'Мой аккаунт', 'Настройки'],
  'ko-KR': ['계획', '저장됨', '내 계정', '설정'],
  'id-ID': ['Rencana', 'Tersimpan', 'Akun saya', 'Pengaturan'],
};
/** The pages of text beside them, in the rail or behind More. */
const TEXT_PLACES: Record<Language, string[]> = {
  'en-US': ['Help', "What's new"],
  'pt-BR': ['Ajuda', 'Novidades'],
  es: ['Ayuda', 'Novedades'],
  'fr-FR': ['Aide', 'Nouveautés'],
  'de-DE': ['Hilfe', 'Neuigkeiten'],
  'it-IT': ['Guida', 'Novità'],
  'nl-NL': ['Help', 'Nieuws'],
  'ja-JP': ['ヘルプ', '新着情報'],
  'zh-Hans': ['帮助', '新功能'],
  'zh-Hant': ['說明', '新功能'],
  'th-TH': ['ความช่วยเหลือ', 'มีอะไรใหม่'],
  'ru-RU': ['Справка', 'Что нового'],
  'ko-KR': ['도움말', '새로운 기능'],
  'id-ID': ['Bantuan', 'Yang baru'],
};
const MORE: Record<Language, string> = {
  'en-US': 'More',
  'pt-BR': 'Mais',
  es: 'Más',
  'fr-FR': 'Plus',
  'de-DE': 'Mehr',
  'it-IT': 'Altro',
  'nl-NL': 'Meer',
  'ja-JP': 'その他',
  'zh-Hans': '更多',
  'zh-Hant': '更多',
  'th-TH': 'เพิ่มเติม',
  'ru-RU': 'Ещё',
  'ko-KR': '더보기',
  'id-ID': 'Lainnya',
};

// Help and What's new as areas of the planner (src/app-pages.ts), which keep
// the route being edited, and opened on their own, with the planner's bar
// (src/help.ts).

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
test.beforeEach(async ({ context, page }) => {
  await context.route('https://**/*', (r) => r.fulfill({ status: 204 }));
  await mockBasemap(page);
  await mockRouting(page);
  await mockTurnstile(page);
});

/** A route with a destination typed and not yet searched: what only the
 * loaded page holds. */
async function draft(page: Page) {
  // The automatic departure's weather, asked once the route is ready.
  const weather = page.waitForRequest(/api\.open-meteo\.com/);
  await page.goto(twoPointLink('pt-BR'));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await weather;
  await mapIdle(page);
  await page.locator('#add').click();
  const field = page.locator('#points input[id^="location-"]').last();
  await field.fill('Pada');
  // Out of the search, the whole screen on phones, and of the field: the map
  // as it stands when the area changes.
  await field.press('Escape');
  await field.blur();
  const text = () =>
    page
      .locator('#points input[id^="location-"]')
      .evaluateAll((all) => all.map((e) => (e as HTMLInputElement).value));
  const view = () =>
    page.evaluate(() => {
      const map = (
        window as unknown as {
          plannerMap: { getCenter(): number[]; getZoom(): number };
        }
      ).plannerMap;
      return [String(map.getCenter()), map.getZoom()];
    });
  const asked: string[] = [];
  await page.waitForTimeout(1500);
  page.on('request', (r) => {
    if (/route\/v1|route\?json|trace_route|geocode/.test(r.url()))
      asked.push(r.url());
  });
  let loads = 0;
  page.on('load', () => loads++);
  return {
    text,
    view,
    before: await text(),
    map: await view(),
    hash: page.url(),
    asked,
    loads: () => loads,
  };
}

/** The planner as `kept` has it, with nothing loaded or asked again. */
async function unchanged(page: Page, kept: Awaited<ReturnType<typeof draft>>) {
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
  await expect(page).toHaveURL(kept.hash);
  expect(await kept.text()).toEqual(kept.before);
  expect(await kept.view()).toEqual(kept.map);
  expect(kept.asked).toEqual([]);
  expect(kept.loads()).toBe(0);
}

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [640, 900],
  [568, 320],
  [1280, 800],
])
  for (const id of ['help', 'changelog'] as const)
    test(`${id} opens over the planner, and the navigation or Back returns to it as it was, at ${width}×${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const kept = await draft(page);
      expect(kept.before).toContain('Pada');
      const length = await page.evaluate(() => history.length);
      for (const way of ['bar', 'back', 'bar'] as const) {
        await openArea(page, id);
        await expect(page.locator(`#${id}-title`)).toBeFocused();
        await expect(page.locator(`#${id}-pt`)).toBeVisible();
        await expect(page.locator(`#${id}-en`)).toBeHidden();
        await expect(page.locator(`#${id}-loading`)).toBeHidden();
        // Its own public address, with the route.
        const at = new URL(page.url());
        expect([at.pathname, at.search, at.hash]).toEqual([
          `/${id}`,
          '?lang=pt-BR',
          new URL(kept.hash).hash,
        ]);
        await expect(page).toHaveTitle(
          id === 'help' ? /Ajuda/ : 'Nautavo: Novidades',
        );
        expect(
          await page
            .locator(`#${id}-area .area-body`)
            .evaluate((e) => e.scrollWidth <= e.clientWidth),
        ).toBe(true);
        if (way === 'bar') await page.locator('#nav-plan').click();
        else await page.goBack();
        await unchanged(page, kept);
        await expect(page).toHaveTitle(/Planejador/);
      }
      // One entry of the history, left each time.
      expect(await page.evaluate(() => history.length)).toBe(length + 1);
      // The editing history goes on: the typed text is undone, then the added
      // stop, which is redone.
      const points = page.locator('#points input[id^="location-"]');
      await page.locator('#undo').click();
      await expect(points.last()).toHaveValue(/-22\.97/);
      await expect(points).toHaveCount(3);
      await page.locator('#undo').click();
      await expect(points).toHaveCount(2);
      await page.locator('#redo').click();
      await expect(points).toHaveCount(3);
    });

test("Help to What's new is one step of the history, and Back returns to the area it was opened from", async ({
  page,
}) => {
  const kept = await draft(page);
  await openArea(page, 'saved');
  await openArea(page, 'help');
  await openArea(page, 'changelog');
  await expect(page).toHaveURL(/\/changelog\?lang=pt-BR#/);
  await page.goBack();
  await expect(page.locator('#saved-area')).toBeVisible();
  await expect(page).toHaveURL(/\/saved\?lang=pt-BR#/);
  await page.goForward();
  await expect(page.locator('#changelog-pt')).toBeVisible();
  await expect(page).toHaveURL(/\/changelog\?lang=pt-BR#/);
  // Every other place of the navigation leaves it too.
  for (const area of ['settings', 'account', 'saved', 'plan'] as const) {
    await openArea(page, 'help');
    await openArea(page, area);
    await expect(page).toHaveURL(kept.hash.replace('/plan', `/${area}`));
  }
  await unchanged(page, kept);
});

test('places changed faster than the browser steps back end at the last one, under its address', async ({
  page,
}) => {
  const kept = await draft(page);
  const choose = (...ids: string[]) =>
    page.evaluate((ids) => {
      for (const id of ids) document.getElementById(id)!.click();
    }, ids);
  await choose('nav-help', 'nav-plan', 'nav-changelog');
  await expect(page.locator('#changelog-pt')).toBeVisible();
  await expect(page).toHaveURL(/\/changelog\?lang=pt-BR#/);
  await page.goBack();
  await unchanged(page, kept);
  await choose('nav-help', 'nav-plan', 'nav-help', 'nav-plan');
  await unchanged(page, kept);
  await page.waitForTimeout(300);
  await unchanged(page, kept);
});

test('a route that ends while Help shows is in the address on the way back, and is not routed twice', async ({
  page,
}) => {
  await page.goto(twoPointLink('pt-BR'));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  const before = page.url();
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let routes = 0;
  await page.route(/route\/v1|valhalla\/route/, async (route) => {
    routes++;
    await held;
    await route.fallback();
  });
  await page.locator('#location-1').fill('-22.92, -43.20');
  await page.locator('#location-1').press('Tab');
  await expect.poll(() => routes).toBeGreaterThan(0);
  await openArea(page, 'help');
  release();
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await expect(page).toHaveURL(/\/help\?lang=pt-BR#/);
  const asked = routes;
  await page.goBack();
  await expect(page.locator('body')).toHaveAttribute('data-area', 'plan');
  await expect(page.locator('#location-1')).toHaveValue(/-22\.92/);
  await page.waitForTimeout(500);
  expect(page.url()).not.toBe(before);
  expect(new URL(page.url()).pathname).toBe(new URL(before).pathname);
  expect(routes).toBe(asked);
  await expect(page.locator('#download')).toBeEnabled();
});

test("Help's own links keep the planner: sections scroll, What's new shows in place and the rest opens apart", async ({
  page,
  context,
}) => {
  const kept = await draft(page);
  await openArea(page, 'help');
  const help = page.locator('#help-pt');
  await help.locator('.help-index a[data-section="elevation"]').click();
  await expect(page.locator('#elevation-pt')).toBeInViewport();
  await help.locator('a[data-page-link][href^="./changelog"]').first().click();
  await expect(page.locator('#changelog-area')).toBeVisible();
  await page.locator('#changelog-pt a[data-page-link]').first().click();
  await expect(help).toBeVisible();
  // Any link that would load another page over the planner opens apart.
  expect(
    await page
      .locator('#help-content, #changelog-content')
      .evaluateAll((all) =>
        all.flatMap((e) =>
          [...e.querySelectorAll('a')]
            .filter(
              (a) =>
                a.target !== '_blank' &&
                !a.matches('[data-section]') &&
                !/^\.\/(help|changelog)\b/.test(a.getAttribute('href')!),
            )
            .map((a) => a.getAttribute('href')),
        ),
      ),
  ).toEqual([]);
  // A new tab, when asked for one, has the page on its own.
  await openArea(page, 'plan');
  await page.setViewportSize({ width: 1280, height: 800 });
  const [apart] = await Promise.all([
    context.waitForEvent('page'),
    page.locator('#nav-help').click({ modifiers: ['ControlOrMeta'] }),
  ]);
  await expect(apart.locator('#help-pt')).toBeVisible();
  await expect(apart.locator('body')).toHaveClass(/help-page/);
  await apart.close();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await kept.text()).toEqual(kept.before);
  expect(kept.loads()).toBe(0);
});

test('Help shows its title while its text loads, says when it cannot and reads it when entered again', async ({
  page,
}) => {
  await page.goto(twoPointLink('pt-BR'));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  let asked = 0;
  await page.route(/\/help(\?|$)/, (route) => {
    asked++;
    return route.abort();
  });
  await openArea(page, 'help');
  await expect(page.locator('#help-title')).toHaveText('Ajuda');
  await expect(page.locator('#help-offline')).not.toBeEmpty();
  await expect(page.locator('#help-loading')).toBeHidden();
  expect(asked).toBe(1);
  await openArea(page, 'plan');
  await page.unroute(/\/help(\?|$)/);
  await openArea(page, 'help');
  await expect(page.locator('#help-pt')).toBeVisible();
  await expect(page.locator('#help-offline')).toBeEmpty();
});

test('the public pages and the planner link to no GitHub page', async ({
  request,
}) => {
  for (const path of pagePaths) {
    const html = await (await request.get(base + path)).text();
    expect(html, path).not.toMatch(/github\.com/);
  }
});

test('Help opened on its own goes to each area, the route of its address kept', async ({
  page,
}) => {
  const link = twoPointLink('pt-BR');
  const hash = link.slice(link.indexOf('#'));
  for (const [tap, area] of [
    ['#nav-plan', 'plan'],
    ['#nav-saved', 'saved'],
    ['#nav-account', 'account'],
    ['#more-settings', 'settings'],
  ] as const) {
    await page.goto('about:blank');
    await page.goto(`${base}help?lang=pt-BR${hash}`);
    if (tap === '#more-settings') await page.locator('#nav-more').tap();
    await page.locator(tap).tap();
    await expect(page.locator('body')).toHaveAttribute('data-area', area);
    await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('body')).toBeFocused();
    expect(new URL(page.url()).pathname).toBe(`/${area}`);
  }
});

for (const path of ['help', 'changelog'])
  test(`an open More holds the page behind it on ${path} opened on its own`, async ({
    page,
  }) => {
    await page.goto(`${base}${path}`);
    await watchBehindMore(page);
    const url = page.url();
    await tapMore(page);
    await expect(page.locator('#more-settings')).toBeFocused();
    expect(await reachedControls(page)).toEqual([
      'More',
      'Settings',
      'Help',
      "What's new",
    ]);
    const more = page.locator('#nav-more');
    const saved = (await page.locator('#nav-saved').boundingBox())!;
    for (const [x, y] of [
      [195, 300],
      [saved.x + saved.width / 2, saved.y + saved.height / 2],
    ] as const) {
      await tapMore(page);
      await page.touchscreen.tap(x, y);
      await expect(page.locator('#more-menu')).toBeHidden();
      await expect(more).toBeFocused();
    }
    await tapMore(page);
    await page
      .locator('#nav-saved')
      .evaluate((control: HTMLElement) => control.click());
    await expect(page.locator('#more-menu')).toBeHidden();
    await expect(more).toBeFocused();
    expect(await behindMore(page)).toEqual([]);
    expect(page.url()).toBe(url);
    await tapMore(page);
    await page.locator('#more-settings').tap();
    await expect(page.locator('body')).toHaveAttribute('data-area', 'settings');
  });

/**
 * What a finger exploring the bar finds, point by point: those where WebKit
 * would look past the bar, with no control of its own part there, and whether
 * the page has text behind it.
 */
const exploreBar = (page: Page) =>
  page.evaluate(() => {
    const nav = document.getElementById('app-nav')!;
    const bar = nav.getBoundingClientRect();
    const controls = [...nav.querySelectorAll('button, a')].filter((control) =>
      control.checkVisibility(),
    );
    const wrong: string[] = [];
    let points = 0;
    for (let y = Math.ceil(bar.top); y < innerHeight; y++)
      for (let x = 0; x < innerWidth; x += 3) {
        points++;
        const hit = document.elementFromPoint(x, y);
        const at = controls.findIndex((control) => control.contains(hit));
        const box = controls[at]?.getBoundingClientRect();
        // Two controls meet within a pixel; the first and the last reach the
        // sides of the screen.
        if (
          !box ||
          (at > 0 && x < box.left - 1) ||
          (at < controls.length - 1 && x > box.right + 1)
        )
          wrong.push(`${x},${y - bar.top} ${hit?.id || hit?.tagName}`);
      }
    const walker = document.createTreeWalker(
      document.querySelector('main')!,
      NodeFilter.SHOW_TEXT,
    );
    let behind = 0;
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement!.checkVisibility()) continue;
      const range = document.createRange();
      range.selectNode(walker.currentNode);
      for (const line of range.getClientRects())
        if (line.bottom > bar.top && line.top < bar.bottom) behind++;
    }
    const above = document.elementFromPoint(innerWidth / 2, bar.top - 2);
    return {
      points,
      wrong,
      behind,
      pageAbove: !!above?.closest('main') && !above.closest('[inert]'),
    };
  });

/** The controls of the bar (a navigation) or of More's menu (a group) as a
 * screen reader gets them: their names, each with whatever else inside it
 * answers by itself. */
async function elementsOf(page: Page, role: 'navigation' | 'group') {
  const named =
    role === 'navigation'
      ? [
          'Main',
          'Principal',
          'Principale',
          'Hauptnavigation',
          'Hoofdnavigatie',
          'メイン',
          '主导航',
          '主選單',
          'เมนูหลัก',
          'Основное меню',
          '주 메뉴',
          'Utama',
        ]
      : Object.values(MORE);
  const session = await page.context().newCDPSession(page);
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  await session.detach();
  const byId = new Map(nodes.map((node) => [node.nodeId, node]));
  type Node = (typeof nodes)[number];
  const inside = (node: Node): Node[] =>
    (node.childIds ?? []).flatMap((id) => {
      const child = byId.get(id);
      if (!child) return [];
      return child.ignored ? inside(child) : [child, ...inside(child)];
    });
  const bar = nodes.find(
    (node) =>
      !node.ignored &&
      node.role?.value === role &&
      named.includes(String(node.name?.value)),
  )!;
  return inside(bar).map((node) => String(node.name?.value));
}

// A finger exploring the bar with VoiceOver must find its controls, never the
// text the page has behind it. Chromium shows what each point and control
// gives; what VoiceOver then says needs an iPhone.
for (const { width, height, insets } of [
  { width: 320, height: 568, insets: NO_INSETS },
  { width: 390, height: 844, insets: { ...NO_INSETS, top: 47, bottom: 34 } },
  {
    width: 844,
    height: 390,
    insets: { top: 0, right: 47, bottom: 21, left: 47 },
  },
])
  for (const language of languages)
    test(`every point of the bar is one of its controls at ${width}×${height} (${language})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await (await safeArea(page)).set(insets);
      const room = width >= 600;
      const names = [...PLACES[language], MORE[language]];
      const check = async (
        where: string,
        { behind = false, above = true } = {},
      ) => {
        const found = await exploreBar(page);
        expect(found.points, where).toBeGreaterThan(1000);
        expect(found.wrong, where).toEqual([]);
        if (above) expect(found.pageAbove, where).toBe(true);
        if (behind) expect(found.behind, where).toBeGreaterThan(0);
        expect(await elementsOf(page, 'navigation'), where).toEqual(
          names.filter((_, i) => room || i !== 3),
        );
      };
      for (const path of ['help', 'changelog-2026-12', 'changelog']) {
        await page.goto(`${base}${path}?lang=${language}`);
        await expect(page.locator('#nav-more .button-label')).toBeVisible();
        await page.evaluate(() => scrollTo(0, 700));
        // Early in a month, What's new may end before the bar.
        const long = path !== 'changelog';
        await check(path, { behind: long, above: long });
      }
      await page.goto(`${base}plan?lang=${language}`);
      for (const area of [
        'plan',
        'saved',
        'account',
        'settings',
        'help',
        'changelog',
      ] as const) {
        await openArea(page, area);
        if (area === 'help' || area === 'changelog')
          await expect(page.locator(`#${area}-area h2`).first()).toBeAttached();
        await check(`${area} area`);
      }
    });

for (const { width, height } of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
])
  for (const language of languages)
    test(`each choice of More is one element over its whole row at ${width}×${height} (${language})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const names = [PLACES[language][3], ...TEXT_PLACES[language]].slice(
        width >= 600 ? 1 : 0,
      );
      const rows = page.locator('#more-menu > :is(button, a):visible');
      for (const path of ['plan', 'help', 'changelog']) {
        const open = async () => {
          await page.goto(`${base}${path}?lang=${language}`);
          await expect(page.locator('#nav-more .button-label')).toBeVisible();
          if (path === 'plan') await openArea(page, 'plan');
          await tapMore(page);
        };
        await open();
        expect(await elementsOf(page, 'group'), path).toEqual(names);
        await expect(rows).toHaveText(names);
        const missed = await rows.evaluateAll((all) =>
          all.flatMap((row) => {
            const box = row.getBoundingClientRect();
            const out: string[] = [];
            for (let y = Math.ceil(box.top); y < Math.floor(box.bottom); y++)
              for (let x = Math.ceil(box.left); x < Math.floor(box.right); x++)
                if (!row.contains(document.elementFromPoint(x, y)))
                  out.push(`${row.id} ${x},${y}`);
            return out;
          }),
        );
        expect(missed, path).toEqual([]);
        // Beside the word, at the row's far end.
        for (const id of await rows.evaluateAll((all) =>
          all.map((r) => r.id),
        )) {
          if (!(await page.locator('#more-menu').isVisible())) await open();
          const box = (await page.locator(`#${id}`).boundingBox())!;
          await page.touchscreen.tap(
            box.x + box.width - 6,
            box.y + box.height / 2,
          );
          await expect(page.locator('#more-menu')).toBeHidden();
          const area = id.replace('more-', '');
          if (path === 'plan' || area === 'settings')
            await expect(page.locator('body')).toHaveAttribute(
              'data-area',
              area,
            );
          else await expect(page).toHaveURL(new RegExp(`/${area}\\b`));
        }
      }
    });

test("a tap over the bar's safe area still opens nothing, and one on a control or just past it does", async ({
  page,
}) => {
  await (await safeArea(page)).set({ ...NO_INSETS, bottom: 34 });
  const body = page.locator('body');
  for (const path of ['plan', 'changelog']) {
    const open = async () => {
      await page.goto(base + path);
      await expect(page.locator('#nav-more .button-label')).toBeVisible();
      // A reload shows the area left open.
      if (path === 'plan') await openArea(page, 'plan');
    };
    await open();
    const url = page.url();
    for (const id of ['nav-saved', 'nav-more']) {
      const box = (await page.locator(`#${id}`).boundingBox())!;
      for (const below of [16, 25, 34])
        await page.touchscreen.tap(
          box.x + box.width / 2,
          box.y + box.height + below,
        );
    }
    await expect(page.locator('#more-menu')).toBeHidden();
    expect(page.url()).toBe(url);
    if (path === 'plan')
      await expect(body).toHaveAttribute('data-area', 'plan');
    const box = (await page.locator('#nav-saved').boundingBox())!;
    for (const y of [box.y - 4, box.y + 1, box.y + box.height + 7]) {
      await open();
      await page.touchscreen.tap(box.x + box.width / 2, y);
      await expect(body, `${y}`).toHaveAttribute('data-area', 'saved');
    }
  }
});

/** Where each piece of `content`'s text stands, with its size: the same in
 * the planner's area as on the page itself. */
const textLayout = (content: Locator) =>
  content.evaluate((article) => {
    const title = document.querySelector<HTMLElement>(
      '.page-area:not([hidden]) .area-title, .help-page article:not([hidden]) h1',
    )!;
    const top = title.getBoundingClientRect().top;
    return [title, ...article.querySelectorAll<HTMLElement>(':not(h1)')]
      .filter((e) => e.getClientRects().length)
      .map((e) => {
        const box = e.getBoundingClientRect();
        const style = getComputedStyle(e);
        return [
          e.tagName,
          ...[box.left, box.top - top, box.width, box.height].map(Math.round),
          style.fontSize,
          style.lineHeight,
          style.fontFamily,
          style.getPropertyValue('text-size-adjust'),
        ].join(' ');
      });
  });

for (const id of ['help', 'changelog'] as const)
  test(`${id} reads the same from More, reloaded and by its address`, async ({
    page,
  }) => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [402, 874],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto('about:blank');
      await page.goto(`${base}plan?lang=pt-BR`);
      await openArea(page, id);
      const text = page.locator(`#${id}-pt`);
      await expect(text).toBeVisible();
      const shown = await textLayout(text);
      // What's new has a few lines alone early in a month.
      expect(shown.length).toBeGreaterThan(id === 'help' ? 100 : 10);
      const head = page.locator(`#${id}-area .area-head`);
      const bar = (await head.boundingBox())!;
      for (const open of [
        () => page.reload(),
        () => page.goto(`${base}${id}?lang=pt-BR`),
      ]) {
        await open();
        await expect(page.locator('body')).toHaveClass(/help-page/);
        await expect(text).toBeVisible();
        expect(await textLayout(text), `${width} px`).toEqual(shown);
        expect(await page.locator('header').boundingBox()).toEqual(bar);
        await expect(page.locator('body')).toBeFocused();
      }
    }
  });

test('Help reloaded over the planner opens on its own, and Back and Forward still lead to the planner and to it', async ({
  page,
}) => {
  await page.goto(twoPointLink('pt-BR'));
  await expect(page.locator('#download')).toBeEnabled({ timeout: 15000 });
  await openArea(page, 'saved');
  const address = page.url();
  await openArea(page, 'help');
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/help-page/);
  await expect(page.locator('#help-pt')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#saved-area')).toBeVisible();
  expect(page.url()).toBe(address);
  await page.goForward();
  await expect(page).toHaveURL(/\/help\?lang=pt-BR#/);
  await expect(page.locator('#help-pt')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#saved-area')).toBeVisible();
});

for (const path of separatePages)
  for (const language of languages)
    test(`${path} has the main navigation, no Back to map and no language menu, opened directly and reloaded (${language})`, async ({
      page,
    }) => {
      const place = path === 'help' || path === 'changelog' ? path : null;
      for (const [width, height] of [
        [320, 568],
        [844, 390],
        [1280, 800],
      ]) {
        await page.setViewportSize({ width, height });
        await page.goto('about:blank');
        await page.goto(`${base}${path}?lang=${language}`);
        for (const reloaded of [false, true]) {
          if (reloaded) await page.reload();
          await expect(
            page.locator(`article[lang="${language}"]`),
          ).toBeVisible();
          await expect(page.locator('article:visible')).toHaveCount(1);
          await expect(page.locator('#back, #language')).toHaveCount(0);
          await expect(page.locator('header')).toHaveText('');
          await expect(page.locator('.brand-name')).toBeVisible();
          await expect(page.locator('body')).toBeFocused();
          await expect(page.locator('#nav-plan')).toHaveText(
            PLACES[language][0],
          );
          // Marked only where the navigation has a place for the page.
          expect(
            await page
              .locator('#app-nav [aria-current], #more-menu [aria-current]')
              .evaluateAll((all) => all.map((e) => e.id)),
          ).toEqual(place ? [`nav-${place}`, 'nav-more', `more-${place}`] : []);
          expect(await coveredControls(page, '#app-nav')).toEqual([]);
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
        }
        await page.locator('#nav-plan').click();
        await expect(page.locator('#route-panel')).toBeVisible();
      }
    });

for (const id of ['terms', 'privacy'] as const)
  test(`${id} opens from Sign in over the planner, marks no place, and Back returns to its link`, async ({
    page,
    context,
  }) => {
    const kept = await draft(page);
    await openArea(page, 'account');
    const email = page.locator('#account-email');
    await email.fill('someone@example.com');
    const at = page.url();
    const link = page.locator(`#account-${id}`);
    for (const way of ['back', 'navigation']) {
      await link.tap();
      await expect(page.locator(`#${id}-title`)).toBeFocused();
      await expect(page.locator(`#${id}-title`)).toHaveCSS(
        'outline-style',
        'none',
      );
      await expect(page.locator(`#${id}-pt`)).toBeVisible();
      await expect(page.locator(`#${id}-en`)).toBeHidden();
      const shown = new URL(page.url());
      expect([shown.pathname, shown.search, shown.hash]).toEqual([
        `/${id}`,
        '?lang=pt-BR',
        new URL(kept.hash).hash,
      ]);
      await expect(page).toHaveTitle(
        id === 'terms' ? 'Nautavo: Termos de uso' : 'Nautavo: Privacidade',
      );
      await expect(
        page.locator('#app-nav [aria-current], #more-menu [aria-current]'),
      ).toHaveCount(0);
      if (way === 'back') await page.goBack();
      else await openArea(page, 'account');
      await expect(page).toHaveURL(at);
      await expect(link).toBeFocused();
      await expect(email).toHaveValue('someone@example.com');
    }
    // The two link to each other in one step of the history.
    const other = id === 'terms' ? 'privacy' : 'terms';
    await link.tap();
    await page.locator(`#${id}-pt a[href^="./${other}"]`).first().click();
    await expect(page.locator(`#${other}-title`)).toBeFocused();
    await page.goBack();
    await expect(link).toBeFocused();
    await openArea(page, 'plan');
    await unchanged(page, kept);
    // A new tab, when asked for one, has the page on its own.
    await openArea(page, 'account');
    const [apart] = await Promise.all([
      context.waitForEvent('page'),
      link.click({ modifiers: ['ControlOrMeta'] }),
    ]);
    await expect(apart.locator('body')).toHaveClass(/help-page/);
    await expect(apart.locator(`#${id}-pt`)).toBeVisible();
    await apart.close();
    // Reloaded, the page is on its own and Back loads the area again.
    await link.tap();
    await page.reload();
    await expect(page.locator('body')).toHaveClass(/help-page/);
    await expect(page.locator(`#${id}-pt`)).toBeVisible();
    await page.goBack();
    await expect(page.locator('#account-out')).toBeVisible();
    await expect(page).toHaveURL(at);
    await page.goForward();
    await expect(page.locator(`#${id}-pt`)).toBeVisible();
  });

test('with no language in the address, Help opens in the one chosen in Settings', async ({
  page,
}) => {
  await page.goto(`${base}plan`);
  await setLanguage(page, 'pt-BR');
  await page.goto(`${base}help`);
  await expect(page.locator('#help-pt')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
});

for (const path of ['help', 'changelog'])
  for (const language of languages)
    test(`the bar of ${path} marks More and the page, whole on phones, and the rail has every place on wide screens (${language})`, async ({
      page,
    }) => {
      await page.goto(`${base}${path}?lang=${language}`);
      const nav = page.locator('#app-nav');
      const [names, texts] = [PLACES[language], TEXT_PLACES[language]];
      for (const [width, height] of [
        [320, 568],
        [360, 640],
        [390, 844],
        [430, 932],
        [568, 320],
        [640, 900],
      ]) {
        await page.setViewportSize({ width, height });
        const room = width >= 600;
        await expect(nav.locator(':is(a, button):visible')).toHaveText([
          ...names.slice(0, room ? 4 : 3),
          MORE[language],
        ]);
        await expect(page.locator('#nav-more')).toHaveAttribute(
          'aria-current',
          'true',
        );
        const box = (await nav.boundingBox())!;
        expect(box.y + box.height).toBeCloseTo(height, 0);
        expect(await coveredControls(page, '#app-nav')).toEqual([]);
        expect(
          await nav.locator('.button-label').evaluateAll((all) =>
            all
              .filter((e) => e.checkVisibility())
              .filter((e) => {
                const word = e.getBoundingClientRect();
                const place = e.parentElement!.getBoundingClientRect();
                return (
                  place.height < 44 ||
                  word.height > 24 ||
                  word.left < place.left - 0.5 ||
                  word.right > place.right + 0.5
                );
              })
              .map((e) => e.textContent),
          ),
          `${width}`,
        ).toEqual([]);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.locator('#nav-more').click();
        const menu = page.locator('#more-menu');
        await expect(menu.locator(':is(a, button):visible')).toHaveText(
          [names[3], ...texts].slice(room ? 1 : 0),
        );
        await expect(menu.locator('[aria-current="page"]')).toHaveAttribute(
          'id',
          `more-${path}`,
        );
        const at = (await menu.boundingBox())!;
        expect(at.y).toBeGreaterThanOrEqual(0);
        expect(at.y + at.height).toBeLessThanOrEqual(box.y);
        await page.keyboard.press('Escape');
      }
      // The end of the page is read above the bar.
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const main = (await page.locator('main').boundingBox())!;
      const bar = (await nav.boundingBox())!;
      expect(main.y + main.height).toBeLessThanOrEqual(bar.y + 0.5);
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(nav.locator(':is(a, button):visible')).toHaveText([
        ...names,
        ...texts,
      ]);
      await expect(page.locator(`#nav-${path}`)).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(await coveredControls(page, '#app-nav')).toEqual([]);
      const rail = (await nav.boundingBox())!;
      expect(rail).toMatchObject({ x: 0, y: 0, height: 800 });
      expect(
        (await page.locator('main').boundingBox())!.x,
      ).toBeGreaterThanOrEqual(rail.width);
    });
