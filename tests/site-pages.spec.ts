import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  previewBase,
  readsVue,
  separatePages,
  watchErrors,
  watchPolicy,
} from './app-helpers';

// The pages beside the app, whose Vue components are rendered at build
// (`prerender` in vite.config.ts), as the published site serves them.

test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (r) => r.fulfill({ status: 204 }));
});

for (const language of ['en', 'pt'] as const)
  test(`the pages beside the app load no Vue and show no error or policy problem, in ${language}`, async ({
    page,
  }) => {
    // What tells Vue's runtime is really in its own build.
    expect(
      readsVue(
        readFileSync(
          'node_modules/vue/dist/vue.runtime.global.prod.js',
          'utf8',
        ),
      ),
    ).toBe(true);
    const problems = [watchErrors(page), watchPolicy(page)];
    const withVue: string[] = [];
    const scripts: Promise<void>[] = [];
    page.on('response', (response) => {
      if (/\.js$/.test(new URL(response.url()).pathname))
        scripts.push(
          response.text().then((code) => {
            if (readsVue(code)) withVue.push(response.url());
          }),
        );
    });
    for (const path of [...separatePages, 'no-such/page']) {
      await page.goto(`${previewBase}${path}?lang=${language}`);
      await expect(page.locator('html')).toHaveAttribute(
        'lang',
        language === 'pt' ? 'pt-BR' : 'en',
      );
      await expect(page.locator('h1:visible')).toHaveCount(1);
    }
    await Promise.all(scripts);
    expect(scripts.length).toBeGreaterThan(0);
    expect(withVue).toEqual([]);
    expect(problems).toEqual([[], []]);
  });

test('Help reads and links without script, in English', async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  expect((await page.goto(`${previewBase}help`))!.status()).toBe(200);
  const article = page.locator('#help-en');
  await expect(article.locator('h1')).toBeVisible();
  await expect(page.locator('#help-pt')).toBeHidden();
  // Every place of the navigation but My account, which a script shows.
  await expect(page.locator('#app-nav a:visible')).toHaveText([
    'Plan',
    'Saved',
    'Settings',
    'Help',
    "What's new",
  ]);
  await expect(page.locator('#nav-help')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('.brand')).toHaveAttribute('href', './plan');
  // Each section of the index is in the page, whose address then names it.
  const sections = await article
    .locator('.help-index a')
    .evaluateAll((links) =>
      links.map((link) => [
        link.getAttribute('href'),
        `?section=${(link as HTMLElement).dataset.section}`,
        !!document.getElementById(
          `${(link as HTMLElement).dataset.section}-en`,
        ),
      ]),
    );
  expect(sections.length).toBeGreaterThan(10);
  for (const [href, own, there] of sections) {
    expect(href).toBe(own);
    expect(there, String(href)).toBe(true);
  }
  await page.locator('#nav-changelog').click();
  await expect(page).toHaveURL(`${previewBase}changelog`);
  await expect(page.locator('#changelog-en h1')).toBeVisible();
  await context.close();
});
