import { globSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  BROWSER_SECONDS,
  browserShards,
  shardFiles,
  SHARDS,
} from './browser-shards';
import { readRepoFile, repoPath } from './repo-files';

/** Every browser spec, as Playwright finds them without a shard. */
const SPECS = globSync('**/*.spec.ts', { cwd: repoPath('tests') }).sort();
const shards = Array.from({ length: SHARDS }, (_, i) =>
  shardFiles(`${i + 1}/${SHARDS}`),
);

it('runs every browser spec in one shard of CI, and only one', () => {
  expect(SPECS.length).toBeGreaterThan(SHARDS);
  expect(shards.flat().sort()).toEqual(SPECS);
});

it('asks CI for the shards there are, each once', () => {
  const ci = readRepoFile('.github/workflows/ci.yml');
  const each = Array.from({ length: SHARDS }, (_, i) => i + 1).join(', ');
  expect(ci).toContain(
    `shardIndex: [${each}]\n        shardTotal: [${SHARDS}]`,
  );
  expect(ci).toContain(
    'BROWSER_SHARD: ${{ matrix.shardIndex }}/${{ matrix.shardTotal }}',
  );
});

it('refuses a shard that is not there', () => {
  for (const shard of [
    '',
    '1',
    `0/${SHARDS}`,
    `${SHARDS + 1}/${SHARDS}`,
    '1/4',
  ])
    expect(() => shardFiles(shard)).toThrow('BROWSER_SHARD');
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
  const shard = shards.find((files) => files.includes('sync.spec.ts'));
  expect(shard).not.toContain('account.spec.ts');
});
