// How long each browser spec takes in CI, for its shards to take about the
// same (tests/browser-shards.ts). It writes tests/browser-seconds.json anew:
//   node scripts/browser-seconds.mjs [CI run IDs]
// Without IDs, the newest 10 green CI runs. Only a run of the last day counts,
// as GitHub keeps the shards' reports that long. A file's seconds are its
// tests' one after the other, the median of the runs that have it; a file no
// longer in tests/ is left out. It downloads with `gh` into an ignored folder.
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  globSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename } from 'node:path';
import process from 'node:process';

const FOLDER = 'browser-seconds.local';
const run = (tool, args, env) =>
  execFileSync(tool, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ...env },
  });

const given = process.argv.slice(2);
const ids = given.length
  ? given
  : JSON.parse(
      run('gh', [
        ...['run', 'list', '--workflow', 'ci.yml', '--status', 'success'],
        ...['--limit', '10', '--json', 'databaseId'],
      ]),
    ).map(({ databaseId }) => String(databaseId));

/** Each file's seconds, one for each run that has it. */
const measured = {};
let runs = 0;
for (const id of ids) {
  const blobs = `${FOLDER}/${id}`,
    report = `${FOLDER}/${id}.json`;
  if (!existsSync(report)) {
    try {
      rmSync(blobs, { recursive: true, force: true });
      run('gh', [
        ...['run', 'download', id, '--dir', blobs],
        ...['--pattern', 'blob-report-*'],
      ]);
    } catch {
      console.log(`${id}: no shard reports are kept.`);
      continue;
    }
    // `gh` gives each artifact a folder; Playwright reads one with them all.
    for (const file of globSync(`${blobs}/*/*.zip`))
      renameSync(file, `${blobs}/${basename(file)}`);
    run('npx', ['playwright', 'merge-reports', '--reporter', 'json', blobs], {
      PLAYWRIGHT_JSON_OUTPUT_NAME: report,
    });
  }
  const { stats, suites } = JSON.parse(readFileSync(report, 'utf8'));
  if (stats.unexpected || stats.flaky) {
    console.log(`${id}: not green, left out.`);
    continue;
  }
  const seconds = {};
  const add = ({ specs = [], suites = [] }) => {
    for (const { file, tests } of specs)
      for (const { results } of tests)
        for (const { duration } of results)
          seconds[file] = (seconds[file] ?? 0) + duration / 1000;
    suites.forEach(add);
  };
  suites.forEach(add);
  for (const [file, took] of Object.entries(seconds))
    (measured[file] ??= []).push(took);
  runs++;
  console.log(`${id}: ${stats.expected} tests, ${stats.skipped} skipped.`);
}
if (!runs) throw new Error('No run could be read.');

const median = (values) => {
  const sorted = values.sort((a, b) => a - b),
    half = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[half]
    : (sorted[half - 1] + sorted[half]) / 2;
};
const list = Object.keys(measured)
  .filter((file) => existsSync(`tests/${file}`))
  .sort()
  .map((file) => [file, Math.max(1, Math.round(median(measured[file])))]);
writeFileSync(
  'tests/browser-seconds.json',
  `${JSON.stringify(Object.fromEntries(list), null, 2)}\n`,
);
console.log(`${list.length} files, from ${runs} runs.`);
