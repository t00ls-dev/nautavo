// @vitest-environment node
import type { PlaywrightTestConfig } from '@playwright/test';
import { globSync, readdirSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { BROWSER_SECONDS, browserShards, SHARDS } from './browser-shards';
import { readRepoFile, repoPath } from './repo-files';

afterEach(() => vi.unstubAllEnvs());

/** Every browser spec, as Playwright finds them without a shard. */
const SPECS = globSync('**/*.spec.ts', { cwd: repoPath('tests') }).sort();
const EACH = Array.from({ length: SHARDS }, (_, i) => i + 1);
/** What Playwright is given in CI, for a shard or, without one, for them all. */
async function configOf(shard?: string): Promise<PlaywrightTestConfig> {
  vi.stubEnv('CI', 'true');
  vi.stubEnv('BROWSER_SHARD', shard);
  vi.resetModules();
  return (await import('../playwright.config')).default;
}
async function shardConfigs(): Promise<PlaywrightTestConfig[]> {
  const configs: PlaywrightTestConfig[] = [];
  // One after the other: each reads the shard as it loads.
  for (const index of EACH) configs.push(await configOf(`${index}/${SHARDS}`));
  return configs;
}

it('gives Playwright every browser spec in one shard, and only one', async () => {
  expect(SPECS.length).toBeGreaterThan(SHARDS);
  const given = (await shardConfigs()).flatMap((config) => config.testMatch);
  expect(given.sort()).toEqual(SPECS.map((file) => `**/tests/${file}`));
});

it('has only specs that Playwright reads by their plain name', () => {
  // It takes each name as a pattern, whatever its case: brackets would match
  // another file or none, and a capital the file of the same name without it.
  const specs = readdirSync(repoPath('tests'), {
    recursive: true,
    encoding: 'utf8',
  }).filter((file) => /\.spec\.[^.]+$/i.test(file));
  expect(specs.filter((file) => !/^[a-z0-9-]+\.spec\.ts$/.test(file))).toEqual(
    [],
  );
});

it('changes nothing else for a shard but the name of its report', async () => {
  const whole = await configOf();
  const shards = await shardConfigs();
  const { testMatch, reporter } = whole;
  for (const shard of shards)
    expect({ ...shard, testMatch, reporter }).toEqual(whole);
  // One folder holds them all before they are merged.
  expect(shards.map(({ reporter }) => reporter)).toEqual(
    EACH.map((index) => [
      ['blob', { fileName: `report-${index}-${SHARDS}.zip` }],
    ]),
  );
});

it('asks CI for the shards there are, each once', () => {
  // The whole matrix: an `exclude` would leave a shard out.
  const ci = readRepoFile('.github/workflows/ci.yml');
  expect(ci).toContain(
    [
      '      matrix:',
      `        shardIndex: [${EACH.join(', ')}]`,
      `        shardTotal: [${SHARDS}]`,
      '    steps:',
    ].join('\n'),
  );
  // The whole step: `--shard` on its command would divide each shard again.
  expect(ci).toContain(
    [
      '      - run: npm run test:browser',
      '        env:',
      '          BROWSER_SHARD: ${{ matrix.shardIndex }}/${{ matrix.shardTotal }}',
      '      - ',
    ].join('\n'),
  );
});

it('refuses a shard that is not there', async () => {
  for (const shard of [
    '',
    '1',
    `0/${SHARDS}`,
    `${SHARDS + 1}/${SHARDS}`,
    '1/4',
  ])
    await expect(configOf(shard)).rejects.toThrow('BROWSER_SHARD');
});

it('keeps a time only for a spec that exists', () => {
  // A spec renamed or removed takes its own out of browser-seconds.json.
  expect(
    Object.keys(BROWSER_SECONDS).filter((file) => !SPECS.includes(file)),
  ).toEqual([]);
});

it('gives a spec not measured yet a shard, whatever its name', () => {
  const specs = [...SPECS, 'a-new.spec.ts', 'zz-new.spec.ts'];
  expect(browserShards(specs).flat().sort()).toEqual(specs.sort());
});

it('keeps the two longest users of the database of accounts apart', () => {
  // One waits while the other empties it.
  const shard = browserShards(SPECS).find((files) =>
    files.includes('sync.spec.ts'),
  );
  expect(shard).not.toContain('account.spec.ts');
});
