// @vitest-environment node
import { execFile } from 'node:child_process';
import process from 'node:process';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

// A build for the browser specs never writes where the site's own goes, nor
// takes what it is for from Deploy's environment (docs/TESTING.md): these stop
// before anything is built.
describe('a build for the browser specs', () => {
  const run = (command: string[], env: Record<string, string>) =>
    promisify(execFile)(process.execPath, command, {
      env: {
        PATH: process.env.PATH,
        ASTRO_TELEMETRY_DISABLED: '1',
        ...env,
      },
    });
  const build = (folder: string[], tested: string) =>
    run(['node_modules/astro/bin/astro.mjs', 'build', ...folder], {
      TESTED: tested,
    });

  it.each([
    [[]],
    [['--outDir', 'dist/site']],
    [['--outDir', '../site.local']],
    [['--outDir', '.']],
  ])('never goes to %j', async (folder) => {
    for (const tested of ['on', 'readable'])
      await expect(build(folder, tested)).rejects.toThrow('*.local/ folder');
  });

  it("never runs with Deploy's environment", async () => {
    await expect(
      run(['scripts/build-tested.mjs'], { CLOUDFLARE_ENV: 'prod' }),
    ).rejects.toThrow('unset CLOUDFLARE_ENV');
  });
});
