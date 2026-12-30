// @vitest-environment node
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  filesOf,
  PERIOD,
  publication,
  versionOf,
  writeSite,
  type Version,
} from './kept-files';

// Which files a tab left open would still find, over publications, a rollback
// and a withdrawal, by a clock of the test (#557). Nothing here publishes.

const HOUR = 3600_000;
/** A version with a file every one has and one of its own. */
const version = (commit: string, common = 'same'): Version => ({
  commit,
  replacedAt: null,
  files: {
    'base-00000000.js': { sha256: common, bytes: 10 },
    [`print-${commit.padStart(8, '0')}.js`]: { sha256: commit, bytes: 100 },
  },
});
const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((name) => version(name));
const commits = (record: Version[]) => record.map(({ commit }) => commit);
/** Publishes each version at its hour, from the first one alone. */
const publish = (
  steps: [Version, number][],
  options: Partial<Parameters<typeof publication>[2]> = {},
) =>
  steps
    .slice(1)
    .reduce(
      (live, [next, at]) =>
        publication(live, next, { now: at * HOUR, ...options }).after,
      [steps[0][0]],
    );

describe('the versions a site would keep the files of', () => {
  it('are all those replaced in the last 24 hours, however many', () => {
    const many = Array.from({ length: 30 }, (_, i): [Version, number] => [
      version(`v${i}`),
      i * 0.5,
    ]);
    expect(publish(many)).toHaveLength(30);
    expect(filesOf(publish(many)).size).toBe(31);
  });

  it('count from when each was replaced, not published', () => {
    // A was live for ten days: its tabs are as recent as its last hour.
    const record = publish([
      [a, 0],
      [b, 240],
      [c, 263],
    ]);
    expect(commits(record)).toEqual(['c', 'b', 'a']);
    const later = publication(record, d, { now: 240 * HOUR + PERIOD }).after;
    expect(commits(later)).toEqual(['d', 'c', 'b']);
    // Only what no kept version has leaves.
    expect([...filesOf(later).keys()]).toContain('base-00000000.js');
    expect([...filesOf(later).keys()]).not.toContain('print-0000000a.js');
  });

  it('are the same in both deployments of a publication', () => {
    const live = publish([
      [a, 0],
      [b, 1],
    ]);
    const { bridge, after } = publication(live, c, { now: 2 * HOUR });
    expect(commits(bridge)).toEqual(['b', 'c', 'a']);
    expect(commits(after)).toEqual(['c', 'b', 'a']);
    expect(filesOf(bridge)).toEqual(new Map(filesOf(after)));
  });

  it('have the one rolled back from, from the correction on', () => {
    const live = publish([
      [a, 0],
      [b, 1],
    ]);
    // C goes live at 2 and is taken out: the bridge, with its files, is back.
    const { bridge } = publication(live, c, { now: 2 * HOUR });
    const corrected = publication(bridge, d, { now: 20 * HOUR }).after;
    expect(commits(corrected)).toEqual(['d', 'b', 'c', 'a']);
    expect(corrected.map(({ replacedAt }) => replacedAt)).toEqual([
      null,
      20 * HOUR,
      20 * HOUR,
      HOUR,
    ]);
  });

  it('leave out a version withdrawn, but for what others have', () => {
    const live = publish([
      [a, 0],
      [b, 1],
    ]);
    const { bridge, after } = publication(live, c, {
      now: 2 * HOUR,
      withdrawn: ['a'],
    });
    for (const record of [bridge, after]) {
      expect(commits(record)).not.toContain('a');
      expect([...filesOf(record).keys()].sort()).toEqual([
        'base-00000000.js',
        'print-0000000b.js',
        'print-0000000c.js',
      ]);
    }
  });

  it('give way from the oldest at the limit, never the last two', () => {
    const live = publish([
      [a, 0],
      [b, 1],
      [c, 2],
    ]);
    const now = 3 * HOUR;
    const most = { files: 4, bytes: 1e6 };
    const { after, dropped } = publication(live, d, { now, most });
    expect(commits(after)).toEqual(['d', 'c', 'b']);
    expect(dropped).toEqual(['a']);
    expect(() =>
      publication(live, d, { now, most: { files: 2, bytes: 1e6 } }),
    ).toThrow('alone pass the limit');
  });

  it('stop at a name with two contents', () => {
    expect(() =>
      publication([a], version('b', 'other'), { now: HOUR }),
    ).toThrow('has two contents');
  });
});

describe('the site with the files kept', () => {
  let dir: string;
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'kept-files-'));
    for (const name of ['one', 'two']) {
      await mkdir(path.join(dir, name, 'assets'), { recursive: true });
      await writeFile(path.join(dir, name, 'plan.html'), name);
      await writeFile(path.join(dir, name, 'assets', `${name}-0.js`), name);
    }
  });
  afterAll(() => rm(dir, { recursive: true }));
  const at = (name: string) => path.join(dir, name);

  it('has the pages of one alone and only files as they were built', async () => {
    const [one, two] = await Promise.all(
      ['one', 'two'].map((name) => versionOf(name, at(name))),
    );
    const { after } = publication([one], two, { now: HOUR });
    const read = (text: string) => () => Promise.resolve(Buffer.from(text));
    expect(await writeSite(at('two'), after, read('one'), at('out'))).toBe(1);
    expect(await readdir(at('out'))).toEqual(['assets', 'plan.html']);
    expect(await versionOf('', at('out'))).toMatchObject({
      files: { ...one.files, ...two.files },
    });
    await expect(
      writeSite(at('two'), after, read('a page'), at('out')),
    ).rejects.toThrow('is not as it was built');
  });
});
