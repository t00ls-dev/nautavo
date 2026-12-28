import { readdirSync } from 'node:fs';
import { readRepoFile, repoPath } from './repo-files';

/**
 * Divides the browser specs among CI's shards by the time each file takes
 * (playwright.config.ts), so no shard is much longer than the others:
 * Playwright's own `--shard` divides them by number of tests.
 */

/** The shards of the workflow (.github/workflows/ci.yml). */
export const SHARDS = 8;

/** Each spec file's tests, one after the other, in seconds, as CI last
 * measured them (scripts/browser-seconds.mjs writes them). */
export const BROWSER_SECONDS = JSON.parse(
  readRepoFile('tests/browser-seconds.json'),
) as Record<string, number>;

/**
 * `files` in as many shards as CI has: the longest first, each to the shard
 * with the least so far. A file not measured yet counts as the median one, so
 * a new spec runs from its first day. A single file longer than its share is
 * the least its shard can take.
 */
export function browserShards(
  files: readonly string[],
  seconds: Readonly<Record<string, number>> = BROWSER_SECONDS,
): string[][] {
  const known = Object.values(seconds).sort((a, b) => a - b);
  const median = known[known.length >> 1] ?? 1;
  const took = (file: string) => seconds[file] ?? median;
  const shards = Array.from({ length: SHARDS }, () => ({
    files: [] as string[],
    seconds: 0,
  }));
  // By name first, so the same files give the same shards on any machine.
  for (const file of [...files].sort().sort((a, b) => took(b) - took(a))) {
    const least = shards.reduce((a, b) => (b.seconds < a.seconds ? b : a));
    least.files.push(file);
    least.seconds += took(file);
  }
  return shards.map((shard) => shard.files);
}

/** The files of `shard`, written as `1/8`, among the specs of tests/. */
export function shardFiles(shard: string): string[] {
  const [, index, total] = /^(\d+)\/(\d+)$/.exec(shard) ?? [];
  if (Number(total) !== SHARDS || Number(index) < 1 || Number(index) > SHARDS)
    throw new Error(
      `BROWSER_SHARD is "${shard}": 1/${SHARDS} to ${SHARDS}/${SHARDS} are the shards.`,
    );
  const specs = readdirSync(repoPath('tests'), {
    recursive: true,
    encoding: 'utf8',
  }).filter((file) => file.endsWith('.spec.ts'));
  const files = browserShards(specs)[Number(index) - 1];
  if (!files.length) throw new Error(`Shard ${shard} has no spec to run.`);
  return files;
}
