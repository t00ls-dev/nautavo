// A study for #557, which nothing of Deploy runs: which versions' hashed
// files a publication would carry so that a tab goes on working for a time
// after its version was replaced, however many came since.
//
// Each deployment would carry a record of the versions whose files it has:
// the one it serves, first, and each other one with when it was replaced. The
// next publication reads it from the site live, takes from there the files
// that no version it builds has, and checks each by its digest. So nothing
// older is built again, and a rollback, which puts an older record back, needs
// no history.
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** How long a version replaced keeps its files, in milliseconds. */
export const PERIOD = 24 * 3600_000;
/** The most a site may hold in /assets/: Cloudflare's limits are 20,000 files
 * and 25 MiB each. */
export const MOST = { files: 2000, bytes: 150_000_000 };

interface Kept {
  sha256: string;
  bytes: number;
}
export interface Version {
  commit: string;
  /** When another took its place; null for the one served and the next. */
  replacedAt: number | null;
  files: Record<string, Kept>;
}

const digest = (contents: Uint8Array) =>
  createHash('sha256').update(contents).digest('hex');

/** The version of `commit`, as it was built in `folder`. */
export async function versionOf(
  commit: string,
  folder: string,
): Promise<Version> {
  const files: Version['files'] = {};
  for (const name of (await readdir(path.join(folder, 'assets'))).sort()) {
    const contents = await readFile(path.join(folder, 'assets', name));
    files[name] = { sha256: digest(contents), bytes: contents.length };
  }
  return { commit, replacedAt: null, files };
}

/** Every file of `versions`, by name. */
export function filesOf(versions: readonly Version[]): Map<string, Kept> {
  const all = new Map<string, Kept>();
  for (const { commit, files } of versions)
    for (const [name, file] of Object.entries(files)) {
      const other = all.get(name);
      if (other && other.sha256 !== file.sha256)
        throw new Error(`/assets/${name} of ${commit} has two contents.`);
      all.set(name, file);
    }
  return all;
}

/**
 * The records of a publication's two deployments, as `next` takes the place
 * of what `live`, the record of the site now, serves: `bridge`, the version
 * live once more, and `after`, the next one, with the same files. `dropped`
 * names the versions the limit left out before their time.
 *
 * A version the record holds with no time was never replaced by one that says
 * so: the next one of a publication that stopped halfway or, after a rollback,
 * the one rolled back from. Its time starts now.
 */
export function publication(
  live: readonly Version[],
  next: Version,
  {
    now,
    period = PERIOD,
    withdrawn = [],
    most = MOST,
  }: {
    now: number;
    period?: number;
    withdrawn?: readonly string[];
    most?: typeof MOST;
  },
): { bridge: Version[]; after: Version[]; dropped: string[] } {
  const [served, ...rest] = live;
  const others = rest
    .map((version) => ({ ...version, replacedAt: version.replacedAt ?? now }))
    .filter(
      ({ commit, replacedAt }) =>
        commit !== next.commit &&
        now - replacedAt < period &&
        !withdrawn.includes(commit),
    )
    .sort((a, b) => b.replacedAt - a.replacedAt);
  const dropped: string[] = [];
  const fits = () => {
    const files = [...filesOf([next, served, ...others]).values()];
    return (
      files.length <= most.files &&
      files.reduce((sum, { bytes }) => sum + bytes, 0) <= most.bytes
    );
  };
  // The one that ends first; never the version live nor the next one.
  while (!fits()) {
    const last = others.pop();
    if (!last) throw new Error('The two versions alone pass the limit.');
    dropped.push(last.commit);
  }
  return {
    bridge: [{ ...served, replacedAt: null }, next, ...others],
    after: [next, { ...served, replacedAt: now }, ...others],
    dropped,
  };
}

/**
 * Writes to `out` the site of `folder` with every file of `record`, taking
 * those it lacks from `read`, and stops at one that is not as it was built.
 * Resolves with how many it took from `read`.
 */
export async function writeSite(
  folder: string,
  record: readonly Version[],
  read: (name: string) => Promise<Uint8Array>,
  out: string,
): Promise<number> {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await cp(folder, out, { recursive: true });
  const own = new Set(await readdir(path.join(out, 'assets')));
  let taken = 0;
  for (const [name, { sha256 }] of filesOf(record)) {
    const contents = own.has(name)
      ? await readFile(path.join(out, 'assets', name))
      : await read(name);
    if (digest(contents) !== sha256)
      throw new Error(`/assets/${name} is not as it was built.`);
    if (own.has(name)) continue;
    await writeFile(path.join(out, 'assets', name), contents);
    taken++;
  }
  return taken;
}
