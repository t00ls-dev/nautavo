import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ACCOUNT = '0123456789abcdef0123456789abcdef';
const TOKEN = 'made-up-analytics-token';
/** Stands in for the network in the script's process: each request is
 * printed to stderr, and FAKE_ANSWER answers it. */
const FAKE_FETCH = `data:text/javascript,${encodeURIComponent(`
globalThis.fetch = async (url, init) => {
  process.stderr.write('request:' + JSON.stringify({ url, init }) + '\\n');
  return new Response(process.env.FAKE_ANSWER ?? '{"data":[]}', {
    status: Number(process.env.FAKE_STATUS ?? 200),
  });
};`)}`;

let home = '';
beforeAll(async () => {
  home = await mkdtemp(path.join(tmpdir(), 'proxy-usage-'));
});
afterAll(() => rm(home, { recursive: true }));

/** Runs the script with only `env` (and an empty home, so no stored
 * credential could be found), the network faked. */
async function usage(env: Record<string, string>, args: string[] = []) {
  const run = await promisify(execFile)(
    process.execPath,
    ['--import', FAKE_FETCH, 'scripts/proxy-usage.mjs', ...args],
    { env: { PATH: process.env.PATH ?? '', HOME: home, ...env } },
  ).then(
    (done) => ({ ...done, code: 0 }),
    (error: unknown) =>
      error as { stdout: string; stderr: string; code: number },
  );
  const requests = run.stderr
    .split('\n')
    .filter((line) => line.startsWith('request:'))
    .map(
      (line) =>
        JSON.parse(line.slice('request:'.length)) as {
          url: string;
          init: { method: string; headers: object; body: string };
        },
    );
  return { ...run, requests };
}

const utcDay = (daysBack: number) => {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  day.setUTCDate(day.getUTCDate() - daysBack);
  return day.toISOString().slice(0, 10);
};

describe('the proxy usage script', () => {
  it('asks Analytics Engine by UTC day, weighing each row by its sampling', async () => {
    const before = utcDay(2);
    const { requests, code } = await usage(
      { CLOUDFLARE_ACCOUNT_ID: ACCOUNT, CLOUDFLARE_ANALYTICS_TOKEN: TOKEN },
      ['--days', '3'],
    );
    expect(code).toBe(0);
    expect(requests).toHaveLength(1);
    const [{ url, init }] = requests;
    expect(url).toBe(
      `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/analytics_engine/sql`,
    );
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ Authorization: `Bearer ${TOKEN}` });
    expect(init.body).toContain('SUM(_sample_interval) AS answers');
    expect(init.body).not.toMatch(/count\(/i);
    expect(init.body).toContain(
      "toStartOfInterval(timestamp, INTERVAL '1' DAY, 'UTC')",
    );
    expect(init.body).toContain('FROM nautavo_proxy_usage_prod');
    expect([before, utcDay(2)]).toContain(
      /toDateTime\('(\d{4}-\d{2}-\d{2}) 00:00:00', 'UTC'\)/.exec(
        init.body,
      )?.[1],
    );
  });

  it('sums each day and service, with the cache, the refusals and the failures apart', async () => {
    const day = '2026-12-12 00:00:00';
    const rows = [
      ['nominatim', 'ok', 'immediate', '10'],
      ['nominatim', 'ok', 'waited', '4'],
      ['nominatim', 'cached', 'none', '30'],
      ['nominatim', 'pace_busy', 'busy', '2'],
      ['nominatim', 'connection_limit', 'none', '1'],
      ['terrain_tiles', 'cached', 'none', '500'],
      ['terrain_tiles', 'daily_limit', 'none', '7'],
      ['terrain_tiles', 'upstream_missing', 'none', '3'],
      ['terrain_tiles', 'upstream_timeout', 'none', '2'],
      ['terrain_tiles', 'invalid', 'none', '1'],
      ['terrain_tiles', 'worker_error', 'none', '1'],
    ].map(([service, outcome, pace, answers]) => ({
      day,
      service,
      outcome,
      pace,
      answers,
    }));
    const { stdout, code } = await usage({
      CLOUDFLARE_ACCOUNT_ID: ACCOUNT,
      CLOUDFLARE_ANALYTICS_TOKEN: TOKEN,
      FAKE_ANSWER: JSON.stringify({ data: rows }),
    });
    expect(code).toBe(0);
    expect(stdout).toContain('Not every request of the Worker');
    const line = (service: string) =>
      stdout
        .split('\n')
        .find((row) => row.includes(service))!
        .split('│')
        .slice(2, -1)
        .map((cell) => cell.trim().replace(/'/g, ''));
    // day, service, total, waited, passed_on, cached, pace, connection,
    // daily, request, upstream, network, cancelled, worker, other
    expect(line('nominatim')).toEqual(
      ['2026-12-12', 'nominatim', 47, 4, 14, 30, 2, 1, 0, 0, 0, 0, 0, 0, 0].map(
        String,
      ),
    );
    expect(line('terrain_tiles')).toEqual(
      [
        '2026-12-12',
        'terrain_tiles',
        514,
        0,
        0,
        500,
        0,
        0,
        7,
        1,
        3,
        2,
        0,
        1,
        0,
      ].map(String),
    );
  });

  it('reads only its two variables and prints neither', async () => {
    const missing = await usage({ CLOUDFLARE_API_TOKEN: 'deploy-token' });
    expect(missing.code).toBe(1);
    expect(missing.stderr).toContain('CLOUDFLARE_ANALYTICS_TOKEN');
    expect(missing.requests).toEqual([]);
    const refused = await usage({
      CLOUDFLARE_ACCOUNT_ID: ACCOUNT,
      CLOUDFLARE_ANALYTICS_TOKEN: TOKEN,
      FAKE_STATUS: '403',
      FAKE_ANSWER: '{"errors":[]}',
    });
    expect(refused.code).toBe(1);
    expect(refused.stderr).toContain('Account Analytics: Read');
    const printed = (run: { stdout: string; stderr: string }) =>
      `${run.stdout}${run.stderr.replace(/^request:.*$/gm, '')}`;
    expect(printed(refused)).not.toContain(TOKEN);
    for (const args of [
      ['--days', '0'],
      ['--days', '91'],
      ['--dataset', 'x; DROP'],
    ]) {
      const wrong = await usage(
        { CLOUDFLARE_ACCOUNT_ID: ACCOUNT, CLOUDFLARE_ANALYTICS_TOKEN: TOKEN },
        args,
      );
      expect(wrong.code, args.join(' ')).toBe(1);
      expect(wrong.requests).toEqual([]);
    }
  });
});
