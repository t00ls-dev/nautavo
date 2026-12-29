import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  devBrandFile,
  devIcons,
  inDevelopment,
  isDevelopment,
} from '../src/dev-mode';
import { siteProfile } from '../config/profile';
import { builtPages, readPage, readRepoFile } from './repo-files';

afterEach(() => void vi.unstubAllEnvs());

it("is on only in the environment the preview's entry makes, behind Access", () => {
  const on = { BEHIND_ACCESS: 'on' };
  expect(isDevelopment(inDevelopment(on))).toBe(true);
  expect(isDevelopment({ ...inDevelopment(on), ACCOUNTS: 'on' })).toBe(true);
  for (const env of [{}, on, { ENV: 'dev' }, inDevelopment({})])
    expect(isDevelopment(env)).toBe(false);
});

it('gives each development build an ID of its own, even of one commit in one second', async () => {
  const buildId = async () => {
    const { constants } = await siteProfile(true);
    return JSON.parse(constants['import.meta.env.BUILD_ID']) as string;
  };
  vi.stubEnv('CLOUDFLARE_ENV', 'preview');
  vi.useFakeTimers({ now: Date.UTC(2026, 11, 19, 12) });
  try {
    const ids = [await buildId(), await buildId()];
    for (const id of ids)
      expect(id).toMatch(/^([0-9a-f]{7,}(-dirty)?|unknown)-20261219T120000Z-/);
    expect(ids[0]).not.toBe(ids[1]);
  } finally {
    vi.useRealTimers();
  }
  vi.stubEnv('CLOUDFLARE_ENV', 'prod');
  expect(await buildId()).toBe('');
});

/** The pages of a build, whose files' names have a hash of their contents,
 * and whose stamp is of their own headers. */
const pages = [
  ...builtPages(),
  ...['saved', 'settings', 'account'].map((area) => `areas/${area}.html`),
];
const unstamped = (html: string) =>
  html
    .replace(/<!-- Security headers [0-9a-f]{16} /, '<!-- Security headers ')
    .replace(/(\/assets\/[\w.-]+)-[\w-]{8}(?=\.\w+)/g, '$1');

it('changes only the icons and the indexing of a page', () => {
  expect(pages.length).toBeGreaterThan(8);
  for (const file of pages) {
    const site = unstamped(readPage(file));
    const page = unstamped(readPage(file, 'preview'));
    // Each icon the page names is the development one, and none is left.
    expect(page, file).not.toMatch(/\/assets\/icon(-\d+)?\.(svg|png)/);
    expect(page, file).toContain('/assets/icon-dev-midnight.svg');
    expect(page, file).toContain('/assets/icon-dev-midnight-180.png');
    expect(page, file).not.toMatch(/name="robots" content="index/);
    // Nothing else but the files of its own sections in Settings and how it asks
    // for the manifest: its title, names and header are the site's.
    const rest = (html: string) =>
      html
        .replaceAll('icon-dev-midnight', 'icon')
        .replace(/(<meta name="robots" content=")[^"]*/, '$1')
        .replace(/<link [^>]*href="\/assets\/dev-settings\.[^>]*>/g, '')
        .replace(/ ?\/assets\/dev-settings\.\w+/g, '')
        .replace(' crossorigin="use-credentials"', '');
    expect(rest(page), file).toBe(rest(site));
  }
});

it("asks for the manifest with the site's cookies behind Access", () => {
  const link = '<link rel="manifest" crossorigin="use-credentials"';
  // The page not found has none.
  for (const file of pages.filter((file) => file !== '404.html')) {
    expect(readPage(file, 'preview'), file).toContain(link);
    expect(readPage(file), file).not.toContain('use-credentials');
  }
});

describe('the Wrangler profile chooses the mode of a build', () => {
  interface Change {
    main?: string | undefined;
    vars?: Record<string, unknown>;
  }
  /** The build's settings for the profile `name` (undefined for none), its
   * entry and variables changed by `change` (undefined removes one). */
  async function built(name: string | undefined, change: Change = {}) {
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
      const { development, constants } = await siteProfile(true);
      return {
        development,
        preview: constants['import.meta.env.PREVIEW'],
        hasId: constants['import.meta.env.BUILD_ID'] !== '""',
        cookies: constants['import.meta.env.BEHIND_ACCESS'],
        analytics: constants['import.meta.env.VITE_PUBLIC_POSTHOG_KEY'],
      };
    } finally {
      process.chdir(root);
      rmSync(dir, { recursive: true });
    }
  }
  const dev = { development: true, preview: 'true', hasId: true };
  const site = { development: false, preview: 'false', hasId: false };

  it('preview in the development mode, prod and none as the site', async () => {
    expect(await built('preview')).toMatchObject(dev);
    expect(await built('prod')).toMatchObject(site);
    expect(await built(undefined)).toMatchObject(site);
  });

  it('whatever the variables, ENV included', async () => {
    expect(await built('preview', { vars: { ENV: 'prod' } })).toMatchObject(
      dev,
    );
    for (const vars of [{ ENV: 'dev' }, { BEHIND_ACCESS: 'on' }])
      expect(await built('prod', { vars })).toMatchObject(site);
  });

  it('and an unknown or incoherent one stops it', async () => {
    for (const name of ['dev', 'PREVIEW', 'preview '])
      await expect(built(name), name).rejects.toThrow('has no variables');
    for (const [name, change] of [
      ['prod', { main: 'src/worker-preview.ts' }],
      ['preview', { main: undefined }],
      ['preview', { main: 'src/worker.ts' }],
      ['preview', { vars: { BEHIND_ACCESS: undefined } }],
      ['preview', { vars: { BEHIND_ACCESS: 'off' } }],
    ] as [string, Change][])
      await expect(
        built(name, change),
        `${name} ${JSON.stringify(change)}`,
      ).rejects.toThrow('does not agree');
  });

  it("keeps the preview's cookies for Access and out of the analytics", async () => {
    vi.stubEnv('VITE_PUBLIC_POSTHOG_KEY', 'phc_of_the_site');
    expect(await built('preview')).toMatchObject({
      cookies: '"on"',
      analytics: '""',
    });
    // The site: the cookies of its account only, and the analytics.
    expect(await built('prod')).toMatchObject({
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
