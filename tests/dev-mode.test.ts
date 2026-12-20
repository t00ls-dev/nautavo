import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  devBrandFile,
  devIcons,
  devPage,
  isDevelopment,
  withCookies,
} from '../src/dev-mode';
import { readRepoFile } from './repo-files';
import viteConfig, { BUILD_INPUT } from '../vite.config';

let config = viteConfig;

afterEach(() => void vi.unstubAllEnvs());

it('is on only for the exact value dev', () => {
  expect(isDevelopment('dev')).toBe(true);
  for (const env of [undefined, null, '', 'prod', 'DEV', ' dev', true, 'test'])
    expect(isDevelopment(env)).toBe(false);
});

it('gives each development build an ID of its own, even of one commit in one second', () => {
  const buildId = () =>
    JSON.parse(
      (
        config({ command: 'build', mode: 'production' }) as {
          define: Record<string, string>;
        }
      ).define['import.meta.env.BUILD_ID'],
    ) as string;
  vi.stubEnv('CLOUDFLARE_ENV', 'preview');
  vi.useFakeTimers({ now: Date.UTC(2026, 11, 19, 12) });
  try {
    const ids = [buildId(), buildId()];
    for (const id of ids)
      expect(id).toMatch(/^([0-9a-f]{7,}(-dirty)?|unknown)-20261219T120000Z-/);
    expect(ids[0]).not.toBe(ids[1]);
  } finally {
    vi.useRealTimers();
  }
  vi.stubEnv('CLOUDFLARE_ENV', 'prod');
  expect(buildId()).toBe('');
});

it('changes only the icons and the indexing of a page', () => {
  const pages = Object.values(BUILD_INPUT).filter((f) => f.endsWith('.html'));
  expect(pages.length).toBeGreaterThan(5);
  for (const file of pages) {
    const source = readRepoFile(file);
    const page = devPage(source);
    // Each icon the page names is the development one, and none is left.
    expect(page, file).not.toMatch(/\/src\/brand\/icon(-\d+)?\.(svg|png)/);
    expect(page, file).toContain('/src/brand/icon-dev-midnight.svg');
    expect(page, file).toContain('/src/brand/icon-dev-midnight-180.png');
    expect(page, file).not.toMatch(/name="robots" content="index/);
    // Nothing else: its title, names and header are the site's.
    const rest = (html: string) =>
      html
        .replaceAll('icon-dev-midnight', 'icon')
        .replace(/(<meta name="robots" content=")[^"]*/, '$1');
    expect(rest(page), file).toBe(rest(source));
  }
});

it("asks for the manifest with the site's cookies behind Access, and changes nothing else", () => {
  const source = readRepoFile('index.html');
  const page = withCookies(source);
  expect(page).toContain('<link rel="manifest" crossorigin="use-credentials"');
  expect(page.replace(' crossorigin="use-credentials"', '')).toBe(source);
});

describe('ENV alone chooses the mode of a build', () => {
  /** The build's settings for the Wrangler environment `name`, its variables
   * changed by `vars` (undefined removes one). */
  function built(name: string, vars: Record<string, string | undefined>) {
    const dir = mkdtempSync(path.join(tmpdir(), 'env-mode-'));
    const { config: wrangler } = ts.parseConfigFileTextToJson(
      'wrangler.jsonc',
      readRepoFile('wrangler.jsonc'),
    ) as { config: { env: Record<string, { vars: object }> } };
    Object.assign(wrangler.env[name].vars, vars);
    writeFileSync(path.join(dir, 'wrangler.jsonc'), JSON.stringify(wrangler));
    const root = process.cwd();
    vi.stubEnv('CLOUDFLARE_ENV', name);
    try {
      process.chdir(dir);
      const { define, plugins, preview } = config({
        command: 'build',
        mode: 'production',
      }) as {
        define: Record<string, string>;
        plugins: { name: string }[];
        preview: { headers: Record<string, string> };
      };
      return {
        mode: define['import.meta.env.ENV'],
        hasId: define['import.meta.env.BUILD_ID'] !== '""',
        cookies: define['import.meta.env.BEHIND_ACCESS'],
        analytics: define['import.meta.env.VITE_PUBLIC_POSTHOG_KEY'],
        noindex: 'X-Robots-Tag' in preview.headers,
        icons: plugins.some(({ name }) => name === 'development-pages'),
      };
    } finally {
      process.chdir(root);
      rmSync(dir, { recursive: true });
    }
  }
  const dev = { mode: '"dev"', hasId: true, noindex: true, icons: true };
  const prod = { mode: '"prod"', hasId: false, noindex: false, icons: false };

  it.each([
    ['dev', dev],
    ['prod', prod],
    [undefined, prod],
    ['', prod],
    ['DEV', prod],
    ['dev ', prod],
  ])('%j, whatever the Wrangler environment or Access', (ENV, mode) => {
    for (const name of ['preview', 'prod'])
      for (const BEHIND_ACCESS of ['on', undefined])
        expect(
          built(name, { ENV, BEHIND_ACCESS }),
          `${name} ${BEHIND_ACCESS}`,
        ).toMatchObject(mode);
  });

  it("keeps the preview's cookies for Access and out of the analytics in both modes", async () => {
    vi.stubEnv('VITE_PUBLIC_POSTHOG_KEY', 'phc_of_the_site');
    vi.resetModules();
    ({ default: config } = await import('../vite.config'));
    for (const ENV of ['dev', 'prod'])
      expect(built('preview', { ENV })).toMatchObject({
        cookies: '"on"',
        analytics: '""',
      });
    // The site: the cookies of its account only, and the analytics.
    expect(built('prod', {})).toMatchObject({
      cookies: '""',
      analytics: '"phc_of_the_site"',
    });
  });
});

it("changes only the manifest's icons", () => {
  const source = readRepoFile('public/manifest.webmanifest');
  const manifest = devIcons(source);
  expect(manifest.match(/\/src\/brand\/[\w-]+-dev-midnight/g)).toHaveLength(4);
  expect(manifest.replaceAll('-dev-midnight', '')).toBe(source);
});

it("draws the development icon as the site's, in other colors only", () => {
  const drawing = (file: string) =>
    readRepoFile(`src/brand/${file}`).replace(/#[0-9a-f]{3,6}/g, '#');
  for (const [site, dev] of [
    ['icon.svg', devBrandFile('icon.svg')],
    ['icon-detail.svg', 'icon-dev-midnight-detail.svg'],
    ['maskable.svg', 'maskable-dev-midnight.svg'],
  ]) {
    expect(drawing(dev)).toBe(drawing(site));
    expect(readRepoFile(`src/brand/${dev}`)).not.toBe(
      readRepoFile(`src/brand/${site}`),
    );
  }
});
