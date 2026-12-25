// @vitest-environment node
import { execFile } from 'node:child_process';
import process from 'node:process';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

// A build to test never writes where the site's own goes, nor takes what it is
// for from Deploy's environment (docs/TESTING.md): these stop before anything
// is built.
describe('the build of the React app', () => {
  const build = (
    folder: string,
    env: Record<string, string> = {},
    ...options: string[]
  ) =>
    promisify(execFile)(
      'node',
      ['scripts/build-react.mjs', ...options, folder],
      { env: { PATH: process.env.PATH, ...env } },
    );

  it.each(['dist', 'dist/site', '../site.local', '.'])(
    'never goes to %s',
    async (folder) => {
      await expect(build(folder)).rejects.toThrow('*.local/ folder');
    },
  );

  it.each(['dist/site', '../dist', '.'])(
    "as the site's own never goes to %s",
    async (folder) => {
      await expect(build(folder, {}, '--publish')).rejects.toThrow(
        '*.local/ folder',
      );
    },
  );

  it("never runs with Deploy's environment", async () => {
    await expect(
      build('.react-build.local/site', { CLOUDFLARE_ENV: 'prod' }),
    ).rejects.toThrow('unset CLOUDFLARE_ENV');
  });
});
