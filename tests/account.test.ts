// @vitest-environment node
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getMigrations } from 'better-auth/db/migration';
import { unstable_readConfig } from 'wrangler';
import { createAuth, exportKey, syncKey } from '../src/auth';
import { EXPORT_PATH, TURNSTILE_HEADER } from '../src/account-format';
import { LOGO_PATH, NAVI_PATH } from '../src/account-email';
import { consume, limitKey, LIMITS } from '../src/rate-limit';
import {
  ACCOUNT_BYTES,
  ACCOUNT_ROWS,
  base64Bytes,
  CLOCK_SLACK_MS,
  ENTRY_BYTES,
  SYNC_PATH,
  type SyncEntry,
  type SyncPage,
  type SyncReply,
} from '../src/sync-format';
import { RESERVE_BYTES } from '../src/sync-server';
import { CLEANUP, cleanUp } from '../src/account-cleanup';
import { DailyCount, FLUSH_EVERY, untilNextDay } from '../src/daily-count';
import worker from '../src/worker';
import {
  ask,
  askCode,
  count,
  ctx,
  env,
  lastCode,
  mocks,
  PASS,
  resetAccounts,
  sent,
  signedIn,
  signIn,
  startAccounts,
  stopAccounts,
  turnstileForms,
  userId,
} from './account-harness';

beforeAll(startAccounts, 60_000);
afterAll(stopAccounts);
beforeEach(resetAccounts);

const ROUTE = '0b6f1a52-7c1e-4f6a-9a3e-2d5b8c4e1f70';
const FAVORITE = '5e2d9c41-3b7a-4c8e-8f1d-6a0b2e9c7d35';
const GONE = '9a4c7e13-1d2b-4e5f-a6b7-c8d9e0f1a2b3';
/** A time a few seconds into 2026-12-01, before every test's clock. */
const at = (second: number) =>
  new Date(Date.UTC(2026, 11, 1, 12, 0, second)).toISOString();
/** A body that holds `bytes` bytes (base64url text of zeros). */
const bodyOf = (bytes: number) => 'A'.repeat(Math.ceil((bytes * 4) / 3));
/** A change as a device sends it, a route's by default. */
const entry = (id: string, change: Partial<SyncEntry> = {}): SyncEntry => ({
  id,
  kind: 'route',
  changedAt: at(1),
  deleted: false,
  body: 'AAAA',
  ...change,
});
/** A deletion mark as a device sends it. */
const mark = (id: string, changedAt = at(1)): SyncEntry => ({
  id,
  kind: 'route',
  changedAt,
  deleted: true,
});
const push = (cookie: string, changes: SyncEntry[]) =>
  ask(SYNC_PATH, { body: { changes }, cookie });
const pull = (after: string, cookie?: string) =>
  ask(`${SYNC_PATH}?after=${encodeURIComponent(after)}`, {
    ...(cookie ? { cookie } : {}),
  });
const page = async (cookie: string, after = '') =>
  (await (await pull(after, cookie)).json()) as SyncPage;
const results = async (cookie: string, changes: SyncEntry[]) =>
  ((await (await push(cookie, changes)).json()) as SyncReply).results;
const statuses = async (cookie: string, changes: SyncEntry[]) =>
  (await results(cookie, changes)).map((result) => result.status);

describe('account routes', () => {
  it('answer 404 where accounts are off, as in prod until launch', async () => {
    for (const path of ['/api/auth/get-session', EXPORT_PATH]) {
      const response = await ask(path, { on: { ...env, ACCOUNTS: 'off' } });
      expect(response.status).toBe(404);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    }
    const response = await askCode('ana@example.com');
    expect(response.status).toBe(200);
  });

  it('sign in with a 6-digit code by email, keeping no IP or browser', async () => {
    const response = await askCode('Ana@Example.com');
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Security-Policy')).toContain(
      "default-src 'none'",
    );
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toEqual(['ana@example.com']);
    expect(sent[0].subject).toBe(`${lastCode()} is your Nautavo code`);
    // The code is never stored as sent.
    const stored = await env.DB.prepare(
      'SELECT value FROM verification',
    ).first<{ value: string }>();
    expect(stored!.value).not.toContain(lastCode());
    const signed = await signIn('ana@example.com', lastCode());
    expect(signed.status).toBe(200);
    const cookie = signed.headers.get('Set-Cookie')!;
    expect(cookie).toMatch(/^__Secure-better-auth\.session_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=2592000/);
    expect(cookie).toMatch(/Path=\/api(;|$)/);
    const session = await env.DB.prepare(
      'SELECT ipAddress, userAgent FROM session',
    ).first();
    expect(session).toEqual({ ipAddress: null, userAgent: null });
    const current = await ask('/api/auth/get-session', {
      cookie: cookie.split(';')[0],
    });
    expect(
      ((await current.json()) as { user: { email: string } }).user.email,
    ).toBe('ana@example.com');
    // Signing out clears the same cookie and ends the session.
    const out = await ask('/api/auth/sign-out', {
      body: {},
      cookie: cookie.split(';')[0],
    });
    expect(out.headers.get('Set-Cookie')).toMatch(
      /Max-Age=0.*Path=\/api|Path=\/api.*Max-Age=0/,
    );
    expect(await count('session')).toBe(0);
  });

  it('write the email in Portuguese when the request asks for it', async () => {
    await ask('/api/auth/email-otp/send-verification-otp', {
      body: { email: 'ana@example.com', type: 'sign-in' },
      headers: {
        [TURNSTILE_HEADER]: PASS,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
    });
    expect(sent[0].subject).toBe(`${lastCode()} é o seu código do Nautavo`);
    expect(sent[0].html).toContain('lang="pt"');
  });

  it('write the email to read whole with images blocked, without links, scripts or tracking', async () => {
    for (const [language, accept, expiry] of [
      ['en', 'en', 'It expires in 10 minutes and works once.'],
      ['pt', 'pt-BR', 'Ele vale por 10 minutos e funciona uma vez.'],
    ] as const) {
      sent.length = 0;
      await ask('/api/auth/email-otp/send-verification-otp', {
        body: { email: 'ana@example.com', type: 'sign-in' },
        headers: { [TURNSTILE_HEADER]: PASS, 'Accept-Language': accept },
      });
      const { html, text } = sent[0];
      const code = lastCode();
      expect(code).toMatch(/^\d{6}$/);
      // The six digits together, as one word to select and copy.
      expect(html).toContain(`>${code}<`);
      expect(text).toContain(`\n${code}\n`);
      for (const body of [html, text]) {
        expect(body).toContain(expiry);
        expect(body).toContain(
          language === 'pt'
            ? 'Se você não pediu, ignore este e-mail.'
            : 'If you did not ask for it, ignore this email.',
        );
      }
      expect(html).toContain(`lang="${language}"`);
      // The logo, named by its alt, and Navi, decorative: the site's own
      // files, the same for everyone.
      const images = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
      expect(images).toEqual([
        expect.stringContaining(`src="https://nautavo.com${LOGO_PATH}"`),
        expect.stringContaining(`src="https://nautavo.com${NAVI_PATH}"`),
      ]);
      expect(images[0]).toContain('alt="Nautavo"');
      expect(images[1]).toContain('alt=""');
      expect(html).not.toMatch(
        /<a\b|<script|<link|@import|url\(|<form|<button/i,
      );
    }
  });

  it('take a code once, within 3 tries and 10 minutes, and only the latest', async () => {
    await askCode('ana@example.com');
    const first = lastCode();
    await askCode('ana@example.com');
    const second = lastCode();
    if (first !== second)
      expect((await signIn('ana@example.com', first)).status).not.toBe(200);
    // Three wrong tries spend the code.
    await askCode('ana@example.com', PASS, '198.51.100.1');
    const third = lastCode();
    const wrong = third === '000000' ? '111111' : '000000';
    for (let i = 0; i < 3; i++)
      expect((await signIn('ana@example.com', wrong)).status).not.toBe(200);
    expect((await signIn('ana@example.com', third)).status).not.toBe(200);
    // An expired code is refused.
    await env.DB.prepare('DELETE FROM rate_limit').run();
    await askCode('ana@example.com');
    await env.DB.prepare('UPDATE verification SET expiresAt = ?1')
      .bind(new Date(Date.now() - 1000).toISOString())
      .run();
    expect((await signIn('ana@example.com', lastCode())).status).not.toBe(200);
  });

  it('send a code only with a Turnstile pass, then within the limit of the address', async () => {
    for (const token of [null, 'forged']) {
      expect((await askCode('ana@example.com', token)).status).toBe(403);
    }
    expect(sent).toHaveLength(0);
    // Refused requests spent nothing of the address's 3 codes.
    for (let i = 0; i < 3; i++)
      expect((await askCode('ana@example.com')).status).toBe(200);
    const refused = await askCode('ana@example.com');
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(14 * 60);
    expect(sent).toHaveLength(3);
    // Turnstile is asked without the IP address.
    expect(turnstileForms.length).toBeGreaterThan(0);
    for (const form of turnstileForms) expect(form.has('remoteip')).toBe(false);
  });

  describe('in the development mode', () => {
    let dev: typeof env;
    beforeEach(() => void (dev = { ...env, ENV: 'dev' }));
    const code = (email: string, on: typeof env, pass = PASS) =>
      ask('/api/auth/email-otp/send-verification-otp', {
        body: { email, type: 'sign-in' },
        headers: { [TURNSTILE_HEADER]: pass },
        on,
      });
    const attempt = (otp: string, on: typeof env) =>
      ask('/api/auth/sign-in/email-otp', {
        body: { email: 'ana@example.com', otp },
        on,
      });

    it('have no request limit, with no token or other setting asked for', async () => {
      // Past 3 an address and 10 and 20 a connection.
      for (let i = 0; i <= LIMITS.signInIp.max; i++)
        expect((await code('ana@example.com', dev)).status).toBe(200);
      for (let i = 0; i <= LIMITS.signInIp.max; i++)
        expect((await attempt('x', dev)).status).not.toBe(429);
      const cookie = await signedIn('bob@example.com');
      await env.DB.prepare('DELETE FROM rate_limit').run();
      for (let i = 0; i <= LIMITS.export.max; i++)
        expect((await ask(EXPORT_PATH, { cookie, on: dev })).status).toBe(200);
      for (let i = 0; i <= LIMITS.sync.max; i++)
        expect((await ask(SYNC_PATH, { cookie, on: dev })).status).toBe(200);
      expect(await count('rate_limit')).toBe(0);
    }, 20_000);

    it("keep Turnstile, Resend's quota, a code's tries and time, and the sizes", async () => {
      expect((await code('ana@example.com', dev, 'forged')).status).toBe(403);
      expect(sent).toHaveLength(0);
      mocks.resendStatus = 429;
      expect((await code('ana@example.com', dev)).status).toBe(503);
      mocks.resendStatus = 200;
      await code('ana@example.com', dev);
      const right = lastCode();
      const wrong = right === '000000' ? '111111' : '000000';
      for (let i = 0; i < 3; i++)
        expect((await attempt(wrong, dev)).status).not.toBe(200);
      expect((await attempt(right, dev)).status).not.toBe(200);
      await code('ana@example.com', dev);
      await env.DB.prepare('UPDATE verification SET expiresAt = ?1')
        .bind(new Date(Date.now() - 1000).toISOString())
        .run();
      expect((await attempt(lastCode(), dev)).status).not.toBe(200);
      await code('ana@example.com', dev);
      expect((await attempt(lastCode(), dev)).status).toBe(200);
      const cookie = await signedIn('bob@example.com');
      const body = 'x'.repeat(3_000_000);
      expect((await ask(SYNC_PATH, { body, cookie, on: dev })).status).toBe(
        413,
      );
    });

    it('is only the exact value dev: any other keeps every limit', async () => {
      for (const ENV of [undefined, '', 'prod', 'DEV', 'dev ', 'development']) {
        await env.DB.prepare('DELETE FROM rate_limit').run();
        const { ENV: _, ...rest } = env;
        void _;
        const on = ENV === undefined ? rest : { ...rest, ENV };
        for (let i = 0; i < LIMITS.codeEmail.max; i++)
          expect((await code('ana@example.com', on)).status, ENV).toBe(200);
        expect((await code('ana@example.com', on)).status, ENV).toBe(429);
      }
    });
  });

  it('take a Turnstile pass only from the site itself', async () => {
    mocks.turnstileHostname = 'elsewhere.example';
    expect((await askCode('ana@example.com')).status).toBe(403);
    expect(sent).toHaveLength(0);
  });

  it('say when the email could not be sent', async () => {
    mocks.resendStatus = 429;
    const response = await askCode('ana@example.com');
    expect(response.status).toBe(503);
    expect(sent).toHaveLength(0);
  });

  it('send at most 10 codes an hour to one connection, before asking Turnstile', async () => {
    for (let i = 0; i < 10; i++)
      expect((await askCode(`rider${i}@example.com`)).status).toBe(200);
    expect(turnstileForms).toHaveLength(10);
    const refused = await askCode('rider10@example.com');
    expect(refused.status).toBe(429);
    expect(turnstileForms).toHaveLength(10);
    expect(
      (await askCode('rider10@example.com', PASS, '198.51.100.2')).status,
    ).toBe(200);
  });

  it('keep the limit rows free of addresses and IPs', async () => {
    await askCode('ana@example.com');
    const rows = await env.DB.prepare('SELECT key FROM rate_limit').all<{
      key: string;
    }>();
    expect(rows.results.length).toBeGreaterThan(0);
    for (const { key } of rows.results) expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(rows.results)).not.toMatch(/example|203\.0\.113/);
  });

  it('open only the paths of the sign-in by code', async () => {
    for (const path of [
      '/api/auth/sign-up/email',
      '/api/auth/sign-in/email',
      '/api/auth/email-otp/reset-password',
      '/api/auth/update-user',
    ])
      expect((await ask(path, { body: {} })).status).toBe(404);
    const other = await ask('/api/auth/email-otp/send-verification-otp', {
      body: { email: 'ana@example.com', type: 'forget-password' },
      headers: { [TURNSTILE_HEADER]: PASS },
    });
    expect(other.status).toBe(400);
  });

  it('export the account, its sessions and its synced entries as sent', async () => {
    expect((await ask(EXPORT_PATH)).status).toBe(401);
    const cookie = await signedIn();
    await push(cookie, [entry(ROUTE, { body: bodyOf(30) })]);
    const response = await ask(EXPORT_PATH, { cookie });
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Disposition')).toContain('attachment');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const data = (await response.json()) as Record<string, unknown>;
    expect(data).toMatchObject({
      account: { email: 'ana@example.com' },
      sessions: [
        {
          createdAt: expect.any(String) as unknown,
          expiresAt: expect.any(String) as unknown,
        },
      ],
      synced: {
        encoding: expect.stringContaining('nautavo-library') as unknown,
        entries: [{ id: ROUTE, kind: 'route', body: bodyOf(30) }],
      },
    });
  });

  it('export an account at most 10 times an hour', async () => {
    const cookie = await signedIn();
    for (let i = 0; i < LIMITS.export.max; i++)
      expect((await ask(EXPORT_PATH, { cookie })).status).toBe(200);
    const refused = await ask(EXPORT_PATH, { cookie });
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0);
  });

  it("keep another address's code when an account is deleted", async () => {
    const cookie = await signedIn('a_b@example.com');
    // An address the deleted one would match if `_` were a wildcard.
    await askCode('axb@example.com');
    expect(
      (await ask('/api/auth/delete-user', { body: {}, cookie })).status,
    ).toBe(200);
    const left = await env.DB.prepare(
      'SELECT identifier FROM verification',
    ).all<{ identifier: string }>();
    expect(left.results.map((row) => row.identifier)).toEqual([
      'sign-in-otp-axb@example.com',
    ]);
  });

  it('delete the account with everything it holds, after a recent sign-in', async () => {
    const cookie = await signedIn();
    // A sign-in older than 15 minutes asks for a new code first.
    await env.DB.prepare('UPDATE session SET createdAt = ?1')
      .bind(new Date(Date.now() - 16 * 60_000).toISOString())
      .run();
    expect(
      (await ask('/api/auth/delete-user', { body: {}, cookie })).status,
    ).toBe(400);
    expect(await count('user')).toBe(1);
    const fresh = await signedIn();
    const accountId = await userId();
    await push(fresh, [entry(ROUTE, { body: bodyOf(900_000) })]);
    expect((await ask(EXPORT_PATH, { cookie: fresh })).status).toBe(200);
    const deleted = await ask('/api/auth/delete-user', {
      body: {},
      cookie: fresh,
    });
    expect(deleted.status).toBe(200);
    for (const table of [
      'user',
      'session',
      'verification',
      'sync_entry',
      'sync_part',
      'sync_state',
    ])
      expect(await count(table)).toBe(0);
    for (const key of [syncKey(accountId), exportKey(accountId)]) {
      const row = await limitKey(env.RATE_LIMIT_KEY, key);
      expect(
        await env.DB.prepare('SELECT key FROM rate_limit WHERE key = ?1')
          .bind(row)
          .first(),
      ).toBeNull();
    }
    const emailRow = await limitKey(
      env.RATE_LIMIT_KEY,
      'code-email:ana@example.com',
    );
    expect(
      await env.DB.prepare('SELECT key FROM rate_limit WHERE key = ?1')
        .bind(emailRow)
        .first(),
    ).toBeNull();
  });
});

describe('the sync', () => {
  it('asks for a sign-in, and takes changes only from the site', async () => {
    expect((await pull('')).status).toBe(401);
    const cookie = await signedIn();
    expect(
      (
        await ask(SYNC_PATH, {
          body: { changes: [entry(ROUTE)] },
          cookie,
          headers: { Origin: 'https://example.org' },
        })
      ).status,
    ).toBe(403);
    expect((await ask(SYNC_PATH, { method: 'PUT', cookie })).status).toBe(405);
  });

  it('keeps the latest write of each entry and gives the changes since a cursor', async () => {
    const cookie = await signedIn();
    expect(
      await statuses(cookie, [entry(ROUTE, { changedAt: at(1) })]),
    ).toEqual(['accepted']);
    const first = await page(cookie);
    expect(first.account).toBe(await userId());
    expect(first.entries).toEqual([entry(ROUTE, { changedAt: at(1) })]);
    expect(first.more).toBe(false);
    // An older write loses; a newer one wins and comes after the cursor.
    expect(
      await statuses(cookie, [
        entry(ROUTE, { changedAt: at(0), body: 'BBBB' }),
      ]),
    ).toEqual(['stale']);
    expect(
      await statuses(cookie, [
        entry(ROUTE, { changedAt: at(2), body: 'CCCC' }),
      ]),
    ).toEqual(['accepted']);
    const next = await page(cookie, first.cursor);
    expect(next.entries).toEqual([
      entry(ROUTE, { changedAt: at(2), body: 'CCCC' }),
    ]);
    expect((await page(cookie, next.cursor)).entries).toEqual([]);
  });

  it("cuts a change's time to the server's clock and 5 minutes", async () => {
    const cookie = await signedIn();
    const ahead = new Date(Date.now() + 60 * 60_000).toISOString();
    const [result] = await results(cookie, [
      entry(ROUTE, { changedAt: ahead }),
    ]);
    expect(result.status).toBe('accepted');
    expect(Date.parse(result.changedAt!)).toBeLessThanOrEqual(
      Date.now() + CLOCK_SLACK_MS,
    );
  });

  it('keeps each account apart, even under the same entry id', async () => {
    const ana = await signedIn();
    await push(ana, [entry(ROUTE, { body: 'AAAA' })]);
    const bob = await signedIn('bob@example.com');
    expect(await statuses(bob, [entry(ROUTE, { body: 'BBBB' })])).toEqual([
      'accepted',
    ]);
    expect((await page(ana)).entries[0].body).toBe('AAAA');
    expect((await page(bob)).entries[0].body).toBe('BBBB');
  });

  it('keeps an entry of 1.5 MB in parts, and gives the changes in pages', async () => {
    const cookie = await signedIn();
    const big = bodyOf(ENTRY_BYTES);
    expect(await statuses(cookie, [entry(ROUTE, { body: big })])).toEqual([
      'accepted',
    ]);
    expect(await count('sync_part')).toBeGreaterThan(1);
    expect(
      await statuses(cookie, [
        entry(FAVORITE, { kind: 'favorite', body: 'AAAA' }),
        mark(GONE),
      ]),
    ).toEqual(['accepted', 'accepted']);
    const first = await page(cookie);
    expect(first.entries.map((e) => e.id)).toEqual([ROUTE]);
    expect(first.entries[0].body).toBe(big);
    expect(first.more).toBe(true);
    const rest = await page(cookie, first.cursor);
    expect(rest.entries).toEqual([
      entry(FAVORITE, { kind: 'favorite', body: 'AAAA' }),
      mark(GONE),
    ]);
    expect(rest.more).toBe(false);
  });

  it('keeps a deletion mark without its entry', async () => {
    const cookie = await signedIn();
    await push(cookie, [entry(ROUTE, { body: bodyOf(600_000) })]);
    expect(await statuses(cookie, [mark(ROUTE, at(5))])).toEqual(['accepted']);
    expect(await count('sync_part')).toBe(0);
    expect((await page(cookie)).entries).toEqual([mark(ROUTE, at(5))]);
  });

  it('refuses entries over 1.5 MB, accounts over 2 MB and new data near the database limit', async () => {
    const cookie = await signedIn();
    expect(
      await statuses(cookie, [entry(ROUTE, { body: bodyOf(ENTRY_BYTES + 3) })]),
    ).toEqual(['too-large']);
    expect(
      await statuses(cookie, [entry(ROUTE, { body: bodyOf(ENTRY_BYTES) })]),
    ).toEqual(['accepted']);
    expect(
      await statuses(cookie, [
        entry(FAVORITE, { body: bodyOf(ACCOUNT_BYTES - ENTRY_BYTES + 3) }),
      ]),
    ).toEqual(['quota']);
    // Near D1's free limit, a deletion still passes and new data does not.
    await env.DB.prepare(
      `INSERT INTO "sync_meta" ("name", "value") VALUES ('size', ?1)
       ON CONFLICT ("name") DO UPDATE SET "value" = excluded."value"`,
    )
      .bind(RESERVE_BYTES + 1)
      .run();
    expect(await statuses(cookie, [entry(FAVORITE, { body: 'AAAA' })])).toEqual(
      ['full'],
    );
    expect(await statuses(cookie, [mark(ROUTE, at(9))])).toEqual(['accepted']);
  });

  it('says of each refused change whether the account holds a copy that is not a deletion', async () => {
    const cookie = await signedIn();
    await push(cookie, [
      entry(ROUTE, { body: bodyOf(ENTRY_BYTES) }),
      mark(GONE),
    ]);
    const answered = (changes: SyncEntry[]) =>
      results(cookie, changes).then((list) =>
        list.map(({ id, status, held }) => ({ id, status, held })),
      );
    // No write in the request: an edit of a route the account has, over
    // the entry limit, then a new place and a route the account holds only
    // as a deletion, over the quota.
    const tooLarge = bodyOf(ENTRY_BYTES + 3);
    const overQuota = bodyOf(ACCOUNT_BYTES - ENTRY_BYTES + 3);
    expect(
      await answered([entry(ROUTE, { changedAt: at(2), body: tooLarge })]),
    ).toEqual([{ id: ROUTE, status: 'too-large', held: true }]);
    expect(
      await answered([
        entry(FAVORITE, { kind: 'favorite', body: overQuota }),
        entry(GONE, { changedAt: at(2), body: overQuota }),
      ]),
    ).toEqual([
      { id: FAVORITE, status: 'quota', held: false },
      { id: GONE, status: 'quota', held: false },
    ]);
    // With a write in the same request, read in the same batch once the
    // writes are done; accepted changes say nothing of it.
    expect(
      await answered([
        entry(FAVORITE, { kind: 'favorite', body: 'AAAA' }),
        entry(ROUTE, { changedAt: at(3), body: tooLarge }),
      ]),
    ).toEqual([
      { id: FAVORITE, status: 'accepted', held: undefined },
      { id: ROUTE, status: 'too-large', held: true },
    ]);
    // Nor do stale ones: the account has a newer copy.
    expect(await answered([mark(ROUTE, at(0))])).toEqual([
      { id: ROUTE, status: 'stale', held: undefined },
    ]);
  });

  it("gives the account's space as its quota counts it, after the request's writes", async () => {
    const cookie = await signedIn();
    const reply = async (changes: SyncEntry[]) =>
      ((await (await push(cookie, changes)).json()) as SyncReply).space;
    const space = (used: number) => ({ used, limit: ACCOUNT_BYTES });
    expect((await page(cookie)).space).toEqual(space(0));
    const route = bodyOf(1_000_000);
    expect(await reply([entry(ROUTE, { body: route })])).toEqual(
      space(base64Bytes(route)),
    );
    // A refused change adds nothing, with a write in the request or none.
    const overQuota = bodyOf(ACCOUNT_BYTES - 1_000_000 + 10);
    expect(
      await reply([entry(FAVORITE, { kind: 'favorite', body: overQuota })]),
    ).toEqual(space(base64Bytes(route)));
    expect(
      await reply([
        entry(GONE, { body: 'AAAA' }),
        entry(FAVORITE, { kind: 'favorite', body: overQuota }),
      ]),
    ).toEqual(space(base64Bytes(route) + 3));
    // Nor does a stale one, and a deletion mark weighs nothing.
    expect(await reply([entry(ROUTE, { changedAt: at(0) })])).toEqual(
      space(base64Bytes(route) + 3),
    );
    expect(await reply([mark(ROUTE, at(2))])).toEqual(space(3));
    expect((await page(cookie)).space).toEqual(space(3));
    // Each account counts its own.
    expect((await page(await signedIn('bob@example.com'))).space).toEqual(
      space(0),
    );
  });

  it('keeps at most 10,000 rows an account', async () => {
    const cookie = await signedIn();
    await env.DB.prepare(
      `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?2)
       INSERT INTO "sync_entry" SELECT ?1, printf('row-%d', i), 'route', ?3, 1, 0, 1 FROM n`,
    )
      .bind(await userId(), ACCOUNT_ROWS, at(0))
      .run();
    expect(await statuses(cookie, [entry(ROUTE)])).toEqual(['limit']);
  });

  it('refuses what it cannot read', async () => {
    const cookie = await signedIn();
    expect((await pull('nope', cookie)).status).toBe(400);
    expect((await push(cookie, [entry(ROUTE), entry(ROUTE)])).status).toBe(400);
    expect((await push(cookie, [])).status).toBe(400);
    expect((await ask(SYNC_PATH, { body: 'not json', cookie })).status).toBe(
      400,
    );
    await push(cookie, [entry(ROUTE)]);
    expect(
      await statuses(cookie, [
        entry(ROUTE, { kind: 'favorite', changedAt: at(3) }),
        entry(FAVORITE, { body: 'not base64url!' }),
        entry(GONE, { deleted: true }),
        entry(FAVORITE, { body: '' }),
      ]),
    ).toEqual(['invalid', 'invalid', 'invalid', 'invalid']);
  });

  it('keeps its copy when a change that is not a deletion comes with an empty body', async () => {
    const cookie = await signedIn();
    await push(cookie, [entry(ROUTE, { body: 'AAAABBBB' })]);
    const index = () =>
      env.DB.prepare(
        'SELECT "changedAt", "deleted", "size", "revision" FROM "sync_entry" WHERE "id" = ?1',
      )
        .bind(ROUTE)
        .first();
    const before = await index();
    expect(
      await statuses(cookie, [entry(ROUTE, { changedAt: at(2), body: '' })]),
    ).toEqual(['invalid']);
    expect(await index()).toEqual(before);
    expect((await page(cookie)).entries).toEqual([
      entry(ROUTE, { body: 'AAAABBBB' }),
    ]);
    // A deletion, which has no body, still passes.
    expect(await statuses(cookie, [mark(ROUTE, at(3))])).toEqual(['accepted']);
    expect((await page(cookie)).entries).toEqual([mark(ROUTE, at(3))]);
    expect(await count('sync_part')).toBe(0);
  });

  it('refuses a body over the longest request before reading it all', async () => {
    const cookie = await signedIn();
    const body = JSON.stringify({
      changes: [entry(ROUTE, { body: bodyOf(ENTRY_BYTES + 100_000) })],
    });
    expect((await ask(SYNC_PATH, { body, cookie })).status).toBe(413);
    // A length declared over the limit is refused without the body.
    expect(
      (
        await ask(SYNC_PATH, {
          body: JSON.stringify({ changes: [entry(ROUTE)] }),
          headers: { 'Content-Length': String(3_000_000) },
          cookie,
        })
      ).status,
    ).toBe(413);
    expect(await count('sync_entry')).toBe(0);
  });

  it('answers at most 120 requests an account an hour', async () => {
    const cookie = await signedIn();
    for (let i = 0; i < LIMITS.sync.max; i++)
      expect((await pull('', cookie)).status).toBe(200);
    const refused = await pull('', cookie);
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0);
  }, 60_000);
});

describe('the daily cleanup', () => {
  const past = new Date(Date.now() - 60_000).toISOString();
  /** `n` expired codes of addresses nobody asked again, in one statement. */
  const expiredCodes = (n: number) =>
    env.DB.prepare(
      `WITH RECURSIVE i(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM i WHERE n < ?1)
       INSERT INTO verification (id, identifier, value, expiresAt, createdAt, updatedAt)
       SELECT 'old-' || n, 'sign-in-otp-' || n || '@example.com', 'x', ?2, ?2, ?2 FROM i`,
    )
      .bind(n, past)
      .run();

  it('deletes expired codes and sessions only, and records the database size', async () => {
    await signedIn();
    await askCode('bia@example.com');
    const [{ userId }] = (
      await env.DB.prepare('SELECT userId FROM session').all<{
        userId: string;
      }>()
    ).results;
    await env.DB.prepare(
      `INSERT INTO session (id, expiresAt, token, createdAt, updatedAt, userId)
       VALUES ('gone', ?1, 'gone-token', ?1, ?1, ?2)`,
    )
      .bind(past, userId)
      .run();
    await expiredCodes(3);
    const done = await cleanUp(env.DB, Date.now());
    expect(done).toMatchObject({ verification: 3, session: 1 });
    expect(done.size).toBeGreaterThan(0);
    // The live session and the code just sent stay.
    expect(await count('session')).toBe(1);
    expect(await count('verification')).toBe(1);
    expect(
      await env.DB.prepare(
        `SELECT value FROM sync_meta WHERE name = 'size'`,
      ).first('value'),
    ).toBe(done.size);
  });

  it('deletes in batches and leaves past its rounds for the next day', async () => {
    await expiredCodes(CLEANUP.batch * CLEANUP.rounds + 1);
    const statements: string[] = [];
    const db = new Proxy(env.DB, {
      get: (target, name) =>
        name === 'prepare'
          ? (sql: string) => (statements.push(sql), target.prepare(sql))
          : (Reflect.get(target, name) as unknown),
    });
    expect((await cleanUp(db, Date.now())).verification).toBe(
      CLEANUP.batch * CLEANUP.rounds,
    );
    expect(await count('verification')).toBe(1);
    // Within the 50 queries of one invocation: the rounds of both tables
    // and the size.
    expect(statements.length).toBeLessThanOrEqual(2 * CLEANUP.rounds + 1);
    expect((await cleanUp(env.DB, Date.now())).verification).toBe(1);
  });

  it('runs from the Cron Trigger only where accounts are on', async () => {
    await expiredCodes(2);
    const tasks: Promise<unknown>[] = [];
    const later = {
      waitUntil: (task: Promise<unknown>) => void tasks.push(task),
    } as unknown as typeof ctx;
    await worker.scheduled({}, { ...env, ACCOUNTS: 'off' }, later);
    expect(tasks).toHaveLength(0);
    await worker.scheduled({}, env, later);
    await Promise.all(tasks);
    expect(await count('verification')).toBe(0);
  });
});

describe("the terrain proxy's daily count", () => {
  const noon = Date.UTC(2026, 11, 11, 12);
  const rows = async () =>
    (
      await env.DB.prepare(
        'SELECT name, day, count FROM daily_count ORDER BY day',
      ).all()
    ).results;
  /** `n` requests to `count` at `now`, each write awaited as the Worker's
   * background task; how many were allowed. */
  const take = async (count: DailyCount, n: number, now = noon) => {
    let allowed = 0;
    for (let i = 0; i < n; i++) {
      const taken = count.take(env.DB, now);
      await taken.write;
      if (taken.allowed) allowed++;
    }
    return allowed;
  };

  it("writes an isolate's first request, then one write every FLUSH_EVERY", async () => {
    const count = new DailyCount('terrain', 1000);
    await take(count, 1);
    expect(await rows()).toEqual([
      { name: 'terrain', day: '2026-12-11', count: 1 },
    ]);
    await take(count, FLUSH_EVERY - 1);
    expect((await rows())[0]).toMatchObject({ count: 1 });
    await take(count, 1);
    expect((await rows())[0]).toMatchObject({ count: 1 + FLUSH_EVERY });
  });

  it('adds every isolate to one count of the day and refuses past the cap', async () => {
    const cap = 3 * FLUSH_EVERY;
    const [a, b] = [
      new DailyCount('terrain', cap),
      new DailyCount('terrain', cap),
    ];
    await take(a, 1 + FLUSH_EVERY);
    await take(b, 1 + FLUSH_EVERY);
    expect((await rows())[0]).toMatchObject({ count: 2 + 2 * FLUSH_EVERY });
    // Each isolate refuses once its own count and the total it read reach
    // the cap; what it served before writing again is the room kept.
    const served = (await take(a, cap)) + (await take(b, cap));
    expect(served).toBeLessThanOrEqual(cap);
    expect(served).toBeGreaterThan(FLUSH_EVERY);
    expect(a.take(env.DB, noon).allowed).toBe(false);
    expect(b.take(env.DB, noon).allowed).toBe(false);
  });

  it('starts again at the next UTC day and deletes the days before', async () => {
    const count = new DailyCount('terrain', FLUSH_EVERY);
    await take(count, 2 * FLUSH_EVERY);
    expect(count.take(env.DB, noon).allowed).toBe(false);
    const tomorrow = Date.UTC(2026, 11, 12, 0, 0, 1);
    expect(untilNextDay(Date.UTC(2026, 11, 11, 23, 59, 59))).toBe(1);
    expect(await take(count, 1, tomorrow)).toBe(1);
    expect(await rows()).toEqual([
      { name: 'terrain', day: '2026-12-12', count: 1 },
    ]);
  });

  it('counts nothing and refuses nothing without a database', () => {
    const count = new DailyCount('terrain', 0);
    expect(count.take(undefined, noon)).toEqual({ allowed: true });
  });
});

describe('the migration', () => {
  it("holds every table and column Better Auth's configuration needs", async () => {
    const { toBeCreated, toBeAdded } = await getMigrations(
      createAuth(env, ctx).options,
    );
    expect([...toBeCreated, ...toBeAdded]).toEqual([]);
  });
});

/** The Worker's secrets, as `scripts/worker-secrets.mjs` names them. */
const WORKER_SECRETS = [
  'BETTER_AUTH_SECRET',
  'RESEND_API_KEY',
  'TURNSTILE_SECRET_KEY',
  'RATE_LIMIT_KEY',
];

/** Runs a Deploy script of `scripts/` with `env` over an environment that
 * holds none of the Worker's secrets. */
function runScript(
  script: string,
  args: string[],
  env: Record<string, string>,
) {
  const base = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !WORKER_SECRETS.includes(name),
    ),
  );
  return promisify(execFile)(process.execPath, [`scripts/${script}`, ...args], {
    env: { ...base, ...env },
  });
}

describe('the environments', () => {
  const read = (env?: string, config = 'wrangler.jsonc') =>
    unstable_readConfig({ config, ...(env && { env }) });

  it('turn accounts on in prod, on its own D1 on Cloudflare', () => {
    const prod = read('prod');
    // The maintainer's infrastructure is not in the repository.
    expect(prod.vars).toEqual({
      ENV: 'prod',
      ACCOUNTS: 'on',
      AUTH_URL: '',
      EMAIL_FROM: '',
    });
    expect(prod.routes).toBeUndefined();
    expect(prod.d1_databases).toEqual([
      {
        binding: 'DB',
        database_name: 'nautavo-prod',
        migrations_dir: 'migrations',
      },
    ]);
  });

  it('are in the development mode, and behind Access, in the preview only', () => {
    expect(read().vars.ENV).toBe('prod');
    expect(read('prod').vars.ENV).toBe('prod');
    expect(read('preview').vars.ENV).toBe('dev');
    for (const env of [undefined, 'prod'])
      expect(read(env).vars).not.toHaveProperty('BEHIND_ACCESS');
  });

  it('run the daily cleanup in prod only (5 Cron Triggers per account)', () => {
    expect(read('prod').triggers).toEqual({ crons: ['0 0 * * *'] });
    for (const env of [undefined, 'preview'])
      expect(read(env).triggers.crons ?? []).toEqual([]);
  });

  it("count the proxies' results each in its own dataset, prod's only in prod", () => {
    const datasets = ([undefined, 'preview', 'prod'] as const).map(
      (env) => read(env).analytics_engine_datasets,
    );
    expect(datasets).toEqual([
      [{ binding: 'PROXY_USAGE', dataset: 'nautavo_proxy_usage_local' }],
      [{ binding: 'PROXY_USAGE', dataset: 'nautavo_proxy_usage_preview' }],
      [{ binding: 'PROXY_USAGE', dataset: 'nautavo_proxy_usage_prod' }],
    ]);
    // Without `remote`, the preview's `wrangler dev` binds a local simulator
    // that discards the points, never prod's dataset.
    expect(datasets[1]?.[0]).not.toHaveProperty('remote');
  });

  it("get prod's domain, sender and D1 from Deploy's environment", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'worker-config-'));
    const out = path.join(dir, 'wrangler.json');
    const values = {
      CLOUDFLARE_ENV: 'prod',
      SITE_ORIGIN: 'https://example.com',
      EMAIL_FROM: 'Example <no-reply@example.com>',
      D1_DATABASE_ID: '00000000-0000-4000-8000-000000000000',
    };
    const write = (env: Record<string, string>) =>
      runScript('worker-config.mjs', [out], env);
    try {
      await write(values);
      const prod = read('prod', out);
      expect(prod.routes).toEqual([
        { pattern: 'example.com', custom_domain: true },
      ]);
      expect(prod.vars).toEqual({
        ENV: 'prod',
        ACCOUNTS: 'on',
        AUTH_URL: 'https://example.com',
        EMAIL_FROM: 'Example <no-reply@example.com>',
      });
      // What Deploy publishes keeps the request limits on, with or without
      // ENV; its address is the tests' own, which Turnstile's answer names.
      const without = <T extends { ENV?: unknown }>({ ENV, ...rest }: T) => {
        void ENV;
        return rest;
      };
      const local = without(env);
      for (const vars of [prod.vars, without(prod.vars)]) {
        await env.DB.prepare('DELETE FROM rate_limit').run();
        const statuses: number[] = [];
        for (let i = 0; i <= LIMITS.codeEmail.max; i++)
          statuses.push(
            (
              await ask('/api/auth/email-otp/send-verification-otp', {
                body: { email: 'ana@example.com', type: 'sign-in' },
                headers: { [TURNSTILE_HEADER]: PASS },
                on: { ...local, ...vars, AUTH_URL: env.AUTH_URL },
              })
            ).status,
          );
        expect(statuses).toEqual([200, 200, 200, 429]);
      }
      expect(prod.d1_databases[0]).toMatchObject({
        database_name: 'nautavo-prod',
        database_id: values.D1_DATABASE_ID,
      });
      // Its paths still lead to the repository's files.
      expect(path.resolve(dir, prod.d1_databases[0].migrations_dir!)).toBe(
        path.resolve('migrations'),
      );
      expect(path.resolve(dir, prod.assets!.directory!)).toBe(
        path.resolve('dist'),
      );
      expect(prod.main).toBe(path.resolve('src/worker.ts'));
      // The daily cleanup's trigger is published with it.
      expect(prod.triggers).toEqual({ crons: ['0 0 * * *'] });
      expect(prod.analytics_engine_datasets).toEqual([
        { binding: 'PROXY_USAGE', dataset: 'nautavo_proxy_usage_prod' },
      ]);
      // A missing or malformed value writes nothing.
      for (const wrong of [
        { SITE_ORIGIN: '' },
        { SITE_ORIGIN: 'http://example.com' },
        { EMAIL_FROM: 'no-reply@example.com' },
        { D1_DATABASE_ID: 'prod' },
        // The development mode is never published.
        { CLOUDFLARE_ENV: 'preview' },
      ])
        await expect(write({ ...values, ...wrong })).rejects.toThrow();
    } finally {
      await rm(dir, { recursive: true });
    }
  });

  it("check the Worker's secrets and write them for its version, never printing them", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'worker-secrets-'));
    const out = path.join(dir, 'secrets.json');
    // Made-up values, each one easy to find in any output.
    const values = Object.fromEntries(
      WORKER_SECRETS.map((name) => [name, `made-up-${name.toLowerCase()}`]),
    );
    const printed = ({ stdout, stderr }: { stdout: string; stderr: string }) =>
      Object.values(values).filter((value) =>
        `${stdout}${stderr}`.includes(value),
      );
    try {
      // Checked only: nothing written.
      expect(
        printed(await runScript('worker-secrets.mjs', [], values)),
      ).toEqual([]);
      await expect(stat(out)).rejects.toThrow();

      // Written: exactly the four, readable by its owner only.
      expect(
        printed(await runScript('worker-secrets.mjs', [out], values)),
      ).toEqual([]);
      expect(JSON.parse(await readFile(out, 'utf8'))).toEqual(values);
      expect((await stat(out)).mode & 0o777).toBe(0o600);
      // Never over a file already there.
      await expect(
        runScript('worker-secrets.mjs', [out], values),
      ).rejects.toThrow();
      await rm(out);

      // A missing or empty one stops it, naming only the missing ones and
      // writing nothing.
      // RESEND_API_KEY not in the environment at all, RATE_LIMIT_KEY empty.
      const withoutResend = Object.fromEntries(
        Object.entries(values).filter(([name]) => name !== 'RESEND_API_KEY'),
      );
      const refused = (await runScript('worker-secrets.mjs', [out], {
        ...withoutResend,
        RATE_LIMIT_KEY: '',
      }).then(
        () => null,
        (error: unknown) => error,
      )) as { stdout: string; stderr: string } | null;
      expect(refused?.stderr).toContain(
        "Set these secrets in Deploy's environment: RESEND_API_KEY, RATE_LIMIT_KEY.",
      );
      expect(printed(refused!)).toEqual([]);
      await expect(stat(out)).rejects.toThrow();
    } finally {
      await rm(dir, { recursive: true });
    }
  });

  it('run the preview on a local D1 of its own, never published', () => {
    const preview = read('preview');
    // Its address and sender come from .dev.vars.preview on its server.
    expect(preview.vars).toEqual({
      ENV: 'dev',
      BEHIND_ACCESS: 'on',
      ACCOUNTS: 'on',
      AUTH_URL: '',
      EMAIL_FROM: '',
    });
    expect(preview.routes).toBeUndefined();
    const ids = [undefined, 'preview'].map(
      (env) => read(env).d1_databases[0].database_id,
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(preview.d1_databases[0].migrations_dir).toBe('migrations');
  });
});

describe('request limits', () => {
  it('count in fixed windows that start again once over', async () => {
    const rule = { window: 60, max: 2 };
    const at = (now: number) => consume(env.DB, 'secret', 'key', rule, now);
    expect((await at(0)).allowed).toBe(true);
    expect((await at(1000)).allowed).toBe(true);
    expect(await at(2000)).toEqual({ allowed: false, retryAfter: 58 });
    expect((await at(60_000)).allowed).toBe(true);
  });
});
