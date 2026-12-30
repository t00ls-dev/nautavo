import { execFile } from 'node:child_process';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';

/** The record of a deployment, /versions.json (scripts/keep-versions.mjs). */
export interface VersionsRecord {
  versions: { commit: string; replacedAt: string | null; files: string[] }[];
  files: Record<string, { sha256: string; bytes: number }>;
  notices: { sha256: string; bytes: number };
}
export const recordOf = async (site: string) =>
  JSON.parse(
    await readFile(path.join(site, 'versions.json'), 'utf8'),
  ) as VersionsRecord;

/** A version as it is built: its commit and the folder of its site. */
export interface Build {
  commit: string;
  site: string;
  /** Of before the script that keeps the files, so its site has no record. */
  unrecorded?: boolean;
}
/** The site of each deployment, in the folder of the publication. */
export const BRIDGE = '.publish.local/previous/dist';
export const AFTER = 'dist';

const SCRIPTS = path.resolve('scripts');
/**
 * Makes in `dir` the two sites of a publication, `BRIDGE` and `AFTER`, with
 * Deploy's own scripts but the builds, which are there already
 * (scripts/build-versions.mjs), and sends neither. `origin` is the site live.
 * Resolves with what the last script says.
 */
export async function publication(
  dir: string,
  origin: string,
  live: Build,
  next: Build,
  {
    env = {},
    tries = 1,
  }: { env?: Record<string, string>; tries?: number } = {},
): Promise<{ stdout: string; stderr: string }> {
  const run = (script: string, ...args: string[]) =>
    promisify(execFile)(
      process.execPath,
      [path.join(SCRIPTS, script), ...args],
      { cwd: dir, env: { PATH: process.env.PATH, ...env } },
    );
  const [own, others] = ['.publish.local/live', '.publish.local/next'];
  for (const [folder, { site }] of [
    [own, live],
    [others, next],
  ] satisfies [string, Build][]) {
    await rm(path.join(dir, folder), { recursive: true, force: true });
    await mkdir(path.join(dir, folder), { recursive: true });
    await cp(site, path.join(dir, folder), { recursive: true });
  }
  // What tells it in the checkout of the version live.
  const script = path.join(
    dir,
    '.publish.local/previous/scripts/keep-versions.mjs',
  );
  await rm(script, { force: true });
  if (!live.unrecorded) {
    await mkdir(path.dirname(script), { recursive: true });
    await writeFile(script, '');
  }
  await run('join-versions.mjs', own, others, BRIDGE);
  await run('join-versions.mjs', others, own, AFTER);
  return run(
    'keep-versions.mjs',
    ...[origin, live.commit, next.commit, String(tries)],
  );
}

/** As if `hours` had passed since the record of `record` was made. */
export function pass(record: VersionsRecord, hours: number) {
  for (const version of record.versions)
    if (version.replacedAt)
      version.replacedAt = new Date(
        Date.parse(version.replacedAt) - hours * 3600_000,
      ).toISOString();
}
