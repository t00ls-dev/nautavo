// @vitest-environment node
import { execFile, execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// What Deploy may publish over what is live (CONTRIBUTING.md, Publication),
// from what Cloudflare tells Wrangler, here a made-up one, in a repository of
// three commits.
describe('the version live', () => {
  const AUTHOR = 'someone@example.com';
  let dir: string;
  /** The commits, from the first, and one of a branch that left at it. */
  let commits: string[];
  let aside: string;
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  const commit = (message: string) => {
    git(
      ...['-c', 'user.name=Test', '-c', `user.email=${AUTHOR}`],
      ...['commit', '--quiet', '--allow-empty', '-m', message],
    );
    return git('rev-parse', 'HEAD');
  };
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'live-version-'));
    git('init', '--quiet');
    commits = ['one', 'two', 'three'].map(commit);
    git('checkout', '--quiet', '--detach', commits[0]);
    aside = commit('aside');
    const bin = path.join(dir, 'node_modules/.bin');
    await mkdir(bin, { recursive: true });
    await writeFile(
      path.join(bin, 'wrangler'),
      `#!${process.execPath}
const [what, how, ...rest] = process.argv.slice(2);
const { deployments, versions } = require(${JSON.stringify(path.join(dir, 'cloudflare.json'))});
console.log(JSON.stringify(
  what === 'deployments' ? deployments
  : how === 'list' ? versions.slice(-10)
  : versions.find(({ id }) => id === rest[0])));
`,
      { mode: 0o755 },
    );
  });
  afterAll(() => rm(dir, { recursive: true }));

  const minute = (at: number) => new Date(at * 60_000).toISOString();
  /** Runs it with the versions made, `[ID, tag]` from the first, and those
   * that went live, in order. */
  async function ask(
    versions: [string, string?][],
    live: (string | string[])[],
    args: string[],
    env: Record<string, string> = {},
  ) {
    const by = { author_email: AUTHOR };
    await writeFile(
      path.join(dir, 'cloudflare.json'),
      JSON.stringify({
        versions: versions.map(([id, tag], i) => ({
          id,
          metadata: { created_on: minute(i), ...by },
          annotations: tag && { 'workers/tag': tag.slice(0, 12) },
        })),
        deployments: live.map((ids, i) => ({
          created_on: minute(100 + i),
          ...by,
          versions: [ids].flat().map((version_id) => ({ version_id })),
        })),
      }),
    );
    const outputs = path.join(dir, 'outputs');
    await writeFile(outputs, '');
    const { stdout, stderr, code } = await promisify(execFile)(
      process.execPath,
      [path.resolve('scripts/live-version.mjs'), ...args],
      {
        cwd: dir,
        env: { PATH: process.env.PATH, GITHUB_OUTPUT: outputs, ...env },
      },
    ).then(
      (done) => ({ ...done, code: 0 }),
      (error: unknown) =>
        error as { stdout: string; stderr: string; code: number },
    );
    expect(stdout + stderr).not.toContain(AUTHOR);
    return { said: stdout, code, outputs: await readFile(outputs, 'utf8') };
  }
  const refused = async (reason: string, ...run: Parameters<typeof ask>) => {
    const { said, code, outputs } = await ask(...run);
    expect(said).toContain(`::error::Nothing was published: `);
    expect(said).toContain(reason);
    expect({ code, outputs }).toEqual({ code: 1, outputs: '' });
  };

  it('is the one before the next', async () => {
    const [one, two] = commits;
    const { outputs } = await ask([['a', one]], ['a'], [two]);
    expect(outputs).toBe(`publish=true\nprevious=${one}\nover=false\n`);
  });

  it('is the one between them too, live when a run stopped halfway', async () => {
    const [one, two, three] = commits;
    const { outputs } = await ask(
      [
        ['a', one],
        ['b', one],
        ['c', two],
      ],
      ['a', 'b'],
      [three, one],
    );
    expect(outputs).toBe(`publish=true\nprevious=${one}\nover=false\n`);
  });

  it('is not published again', async () => {
    const [one, two] = commits;
    const { outputs, code } = await ask(
      [
        ['a', one],
        ['b', two],
      ],
      ['a', 'b'],
      [two],
    );
    expect(code).toBe(0);
    expect(outputs).toContain('publish=false\n');
  });

  describe('after a rollback', () => {
    const back = () =>
      [
        [
          ['a', commits[0]],
          ['b', commits[1]],
        ],
        ['a', 'b', 'a'],
      ] satisfies [[string, string][], string[]];

    it.each([
      ['the run of before it, run again', 1, {}],
      ['another change', 2, {}],
      ['the run, with another version named', 1, { PUBLISH_OVER: 'b' }],
    ])('is not published over by %s', (_, next, env) =>
      refused(
        'rolled back from the version b to a',
        ...back(),
        [commits[next]],
        env,
      ),
    );

    it('is published over once it is named', async () => {
      const [one, , three] = commits;
      const env = { PUBLISH_OVER: 'a' };
      const { outputs } = await ask(...back(), [three], env);
      expect(outputs).toBe(`publish=true\nprevious=${one}\nover=true\n`);
    });
  });

  it('is found after a rollback to one older than the list', async () => {
    const [one, two] = commits;
    const many = Array.from(
      { length: 12 },
      (_, i) => [`v${i}`, one] as [string, string],
    );
    await refused(
      'rolled back',
      many,
      [...many.map(([id]) => id).slice(-9), 'v0'],
      [two],
    );
  });

  it.each<[string, string, () => Parameters<typeof ask>]>([
    [
      'has no commit',
      'was not published by Deploy',
      () => [[['a']], ['a'], [commits[1]]],
    ],
    [
      'is of an unknown commit',
      'was not published by Deploy',
      () => [[['a', '0123456789ab']], ['a'], [commits[1]]],
    ],
    [
      'is of another branch',
      'does not come after',
      () => [[['a', aside]], ['a'], [commits[1]]],
    ],
    [
      'is of a later commit',
      'does not come after',
      () => [[['a', commits[2]]], ['a'], [commits[1]]],
    ],
    [
      'is no longer the one expected',
      'no longer of',
      () => [[['a', commits[1]]], ['a'], [commits[2], commits[0]]],
    ],
    [
      'shares the requests with another',
      'divided between versions',
      () => [
        [
          ['a', commits[0]],
          ['b', commits[0]],
        ],
        ['a', ['a', 'b']],
        [commits[1]],
      ],
    ],
  ])('has nothing published over it when it %s', (_, reason, run) =>
    refused(reason, ...run()),
  );
});
