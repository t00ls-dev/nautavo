// @vitest-environment node
import { readFile } from 'node:fs/promises';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { getMigrations } from 'better-auth/db/migration';
import { getPlatformProxy, unstable_readConfig } from 'wrangler';
import type { AccountEnv, ExecutionContext } from '../src/account-env';
import { createAuth } from '../src/auth';
import { EXPORT_PATH, TURNSTILE_HEADER, TURNSTILE_URL } from '../src/account';
import { RESEND_URL } from '../src/account-email';
import { consume, limitKey } from '../src/rate-limit';
import worker from '../src/worker';

const SITE = 'https://nautavo.com';
/** The Turnstile token the mock accepts. */
const PASS = 'turnstile-pass';
let proxy: Awaited<ReturnType<typeof getPlatformProxy<AccountEnv>>>;
let env: AccountEnv;
/** Emails Resend was asked to send, in order. */
let sent: { to: string[]; subject: string; text: string; html: string }[];
let turnstileChecks: number;
/** Resend's answer status; 429 is its daily quota spent. */
let resendStatus: number;
let background: Promise<unknown>[];
/** The request context: background tasks are awaited after each answer. */
const ctx = {
  waitUntil: (task: Promise<unknown>) => void background.push(task),
} as unknown as ExecutionContext;

beforeAll(async () => {
  proxy = await getPlatformProxy<AccountEnv>({
    persist: false,
    remoteBindings: false,
    envFiles: [],
  });
  const sql = await readFile('migrations/0001_accounts.sql', 'utf8');
  for (const statement of sql
    .replace(/--.*$/gm, '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean))
    await proxy.env.DB.prepare(statement).run();
  env = {
    ...proxy.env,
    ACCOUNTS: 'on',
    AUTH_URL: SITE,
    EMAIL_FROM: 'Nautavo <no-reply@send.nautavo.com>',
    BETTER_AUTH_SECRET: 'b7d9c1f04e6a2385d0c4f1a9e7b3265c8d1f0a4e9b6c3d2a',
    RESEND_API_KEY: 're_test',
    TURNSTILE_SECRET_KEY: 'turnstile-secret',
    RATE_LIMIT_KEY: 'rate-limit-secret',
  };
  const realFetch = globalThis.fetch;
  vi.stubGlobal(
    'fetch',
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url === RESEND_URL) {
        if (resendStatus !== 200)
          return Response.json(
            { name: 'daily_quota_exceeded' },
            { status: resendStatus },
          );
        sent.push(JSON.parse(init?.body as string) as (typeof sent)[number]);
        return Response.json({ id: 'email' });
      }
      if (url === TURNSTILE_URL) {
        turnstileChecks++;
        const form = new URLSearchParams(init?.body as URLSearchParams);
        expect(form.has('remoteip')).toBe(false);
        return Response.json({ success: form.get('response') === PASS });
      }
      return realFetch(input, init);
    },
  );
}, 60_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await proxy?.dispose();
});
beforeEach(async () => {
  sent = [];
  turnstileChecks = 0;
  resendStatus = 200;
  background = [];
  for (const table of [
    'session',
    'account',
    'verification',
    'user',
    'rate_limit',
  ])
    await env.DB.prepare(`DELETE FROM "${table}"`).run();
});

/** A request to the site's Worker, from `ip`, as the browser sends it. */
async function ask(
  path: string,
  options: {
    body?: object;
    headers?: Record<string, string>;
    method?: string;
    ip?: string;
    cookie?: string;
    on?: AccountEnv | Partial<AccountEnv>;
  } = {},
) {
  const response = await worker.fetch(
    new Request(`${SITE}${path}`, {
      method: options.method ?? (options.body ? 'POST' : 'GET'),
      headers: {
        Origin: SITE,
        'cf-connecting-ip': options.ip ?? '203.0.113.7',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.cookie ? { Cookie: options.cookie } : {}),
        ...options.headers,
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    }),
    options.on ?? env,
    ctx,
  );
  await Promise.all(background);
  return response;
}
const askCode = (email: string, token: string | null = PASS, ip?: string) =>
  ask('/api/auth/email-otp/send-verification-otp', {
    body: { email, type: 'sign-in' },
    headers: token ? { [TURNSTILE_HEADER]: token } : {},
    ...(ip ? { ip } : {}),
  });
/** The code of the last email sent. */
const lastCode = () => /\b(\d{6})\b/.exec(sent.at(-1)!.text)![1];
const signIn = (email: string, otp: string) =>
  ask('/api/auth/sign-in/email-otp', { body: { email, otp } });
/** Signs in with a fresh code; the session cookie. */
async function signedIn(email = 'ana@example.com') {
  expect((await askCode(email)).status).toBe(200);
  const response = await signIn(email, lastCode());
  expect(response.status).toBe(200);
  return response.headers.get('Set-Cookie')!.split(';')[0];
}
const count = async (table: string) =>
  (await env.DB.prepare(`SELECT count(*) AS n FROM "${table}"`).first<{
    n: number;
  }>())!.n;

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
  });

  it('say when the email could not be sent', async () => {
    resendStatus = 429;
    const response = await askCode('ana@example.com');
    expect(response.status).toBe(503);
    expect(sent).toHaveLength(0);
  });

  it('send at most 10 codes an hour to one connection, before asking Turnstile', async () => {
    for (let i = 0; i < 10; i++)
      expect((await askCode(`rider${i}@example.com`)).status).toBe(200);
    expect(turnstileChecks).toBe(10);
    const refused = await askCode('rider10@example.com');
    expect(refused.status).toBe(429);
    expect(turnstileChecks).toBe(10);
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

  it('export the account, its sessions and an empty library', async () => {
    expect((await ask(EXPORT_PATH)).status).toBe(401);
    const cookie = await signedIn();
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
      library: {
        format: 'nautavo-library',
        version: 1,
        routes: [],
        favorites: [],
      },
    });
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
    const deleted = await ask('/api/auth/delete-user', {
      body: {},
      cookie: fresh,
    });
    expect(deleted.status).toBe(200);
    for (const table of ['user', 'session', 'verification'])
      expect(await count(table)).toBe(0);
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

describe('the migration', () => {
  it("holds every table and column Better Auth's configuration needs", async () => {
    const { toBeCreated, toBeAdded } = await getMigrations(
      createAuth(env, ctx).options,
    );
    expect([...toBeCreated, ...toBeAdded]).toEqual([]);
  });
});

describe('the environments', () => {
  const read = (env?: string) =>
    unstable_readConfig({ config: 'wrangler.jsonc', ...(env && { env }) });

  it('keep accounts off in prod, on its own D1 on Cloudflare', () => {
    const prod = read('prod');
    expect(prod.vars).toMatchObject({
      ACCOUNTS: 'off',
      AUTH_URL: new URL(SITE).origin,
    });
    expect(prod.d1_databases).toEqual([
      expect.objectContaining({
        binding: 'DB',
        database_name: 'nautavo-prod',
        migrations_dir: 'migrations',
      }),
    ]);
  });

  it('run the preview on a local D1 of its own, never published', () => {
    const preview = read('preview');
    expect(preview.vars).toMatchObject({
      ACCOUNTS: 'on',
      AUTH_URL: 'https://preview.nautavo.com',
    });
    expect(preview.routes).toBeUndefined();
    const ids = [undefined, 'prod', 'preview'].map(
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
