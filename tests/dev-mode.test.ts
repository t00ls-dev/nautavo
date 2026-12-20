import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  devBrandFile,
  devIcons,
  devPage,
  inDevelopment,
  isDevelopment,
  withCookies,
} from '../src/dev-mode';
import { readRepoFile } from './repo-files';
import viteConfig, { BUILD_INPUT } from '../vite.config';

let config = viteConfig;

afterEach(() => void vi.unstubAllEnvs());

it("is on only in the environment the preview's entry makes, behind Access", () => {
  const on = { BEHIND_ACCESS: 'on' };
  expect(isDevelopment(inDevelopment(on))).toBe(true);
  expect(isDevelopment({ ...inDevelopment(on), ACCOUNTS: 'on' })).toBe(true);
  for (const env of [{}, on, { ENV: 'dev' }, inDevelopment({})])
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
  const source = readRepoFile('plan.html');
  const page = withCookies(source);
  expect(page).toContain('<link rel="manifest" crossorigin="use-credentials"');
  expect(page.replace(' crossorigin="use-credentials"', '')).toBe(source);
});

describe('the Wrangler profile chooses the mode of a build', () => {
  interface Change {
    main?: string | undefined;
    vars?: Record<string, unknown>;
  }
  /** The build's settings for the profile `name` (undefined for none), its
   * entry and variables changed by `change` (undefined removes one). */
  function built(name: string | undefined, change: Change = {}) {
    const dir = mkdtempSync(path.join(tmpdir(), 'profile-'));
    const { config: wrangler } = ts.parseConfigFileTextToJson(
      'wrangler.jsonc',
      readRepoFile('wrangler.jsonc'),
    ) as { config: { env: Record<string, { main?: string; vars: object }> } };
    const profile = wrangler.env[name ?? 'prod'];
    if (profile) {
      if ('main' in change) Object.assign(profile, { main: change.main });
      Object.assign(profile.vars, change.vars);
    }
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
        preview: define['import.meta.env.PREVIEW'],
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
  const dev = { preview: 'true', hasId: true, noindex: true, icons: true };
  const site = { preview: 'false', hasId: false, noindex: false, icons: false };

  it('preview in the development mode, prod and none as the site', () => {
    expect(built('preview')).toMatchObject(dev);
    expect(built('prod')).toMatchObject(site);
    expect(built(undefined)).toMatchObject(site);
  });

  it('whatever the variables, ENV included', () => {
    expect(built('preview', { vars: { ENV: 'prod' } })).toMatchObject(dev);
    for (const vars of [{ ENV: 'dev' }, { BEHIND_ACCESS: 'on' }])
      expect(built('prod', { vars })).toMatchObject(site);
  });

  it('and an unknown or incoherent one stops it', () => {
    for (const name of ['dev', 'PREVIEW', 'preview '])
      expect(() => built(name), name).toThrow('has no variables');
    for (const [name, change] of [
      ['prod', { main: 'src/worker-preview.ts' }],
      ['preview', { main: undefined }],
      ['preview', { main: 'src/worker.ts' }],
      ['preview', { vars: { BEHIND_ACCESS: undefined } }],
      ['preview', { vars: { BEHIND_ACCESS: 'off' } }],
    ] as [string, Change][])
      expect(
        () => built(name, change),
        `${name} ${JSON.stringify(change)}`,
      ).toThrow('does not agree');
  });

  it("keeps the preview's cookies for Access and out of the analytics", async () => {
    vi.stubEnv('VITE_PUBLIC_POSTHOG_KEY', 'phc_of_the_site');
    vi.resetModules();
    ({ default: config } = await import('../vite.config'));
    expect(built('preview')).toMatchObject({
      cookies: '"on"',
      analytics: '""',
    });
    // The site: the cookies of its account only, and the analytics.
    expect(built('prod')).toMatchObject({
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
