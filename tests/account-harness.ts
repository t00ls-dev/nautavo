// The site's Worker with the optional account on a local D1 from Wrangler's
// getPlatformProxy (workerd, no network), every migration applied, and
// Resend and Turnstile answered here: shared by the account's unit tests and
// the browser tests of the sync. No test framework is imported, so both
// Vitest and Playwright can use it.
import { readdir, readFile } from 'node:fs/promises';
import type { Language } from '../src/languages';
import { getPlatformProxy } from 'wrangler';
import type { AccountEnv, ExecutionContext } from '../src/account-env';
import { TURNSTILE_URL } from '../src/account';
import {
  DELETION_CODE_PATH,
  DELETION_CONFIRM_PATH,
  DELETION_PATH,
  TURNSTILE_HEADER,
} from '../src/account-format';
import { RESEND_URL, sendCode, type CodeFor } from '../src/account-email';
import worker from '../src/worker';
import { onPreview } from './preview-env';

const SITE = 'https://nautavo.com';
/** The Turnstile token the mock accepts. */
export const PASS = 'turnstile-pass';
/** Emails Resend was asked to send, in order (emptied by `resetAccounts`). */
export const sent: {
  to: string[];
  subject: string;
  text: string;
  html: string;
}[] = [];
/** The forms the Worker sent Turnstile, in order. */
export const turnstileForms: URLSearchParams[] = [];
export const mocks = {
  /** Resend's answer status; 429 is its daily quota spent. */
  resendStatus: 200,
  /** The host Turnstile says a token was passed on. */
  turnstileHostname: new URL(SITE).hostname,
};
export let env: AccountEnv;
/** `env` as `resetAccounts` gives it back: the site's. */
let siteEnv: AccountEnv;
let proxy: Awaited<ReturnType<typeof getPlatformProxy<AccountEnv>>>;
let realFetch: typeof fetch;
const background: Promise<unknown>[] = [];
/** Requests under way: a page closed at the end of a test can leave one its
 * route handler still waits on. */
const underway = new Set<Promise<Response>>();
/** Waits for every request under way, so none meets an emptied or disposed
 * D1. */
async function settled(): Promise<void> {
  while (underway.size) await Promise.allSettled([...underway]);
}
/** The request context: background tasks are awaited after each answer. */
export const ctx = {
  waitUntil: (task: Promise<unknown>) => void background.push(task),
} as unknown as ExecutionContext;

/** Starts the local D1 with every migration and the mocked services. */
export async function startAccounts(): Promise<void> {
  proxy = await getPlatformProxy<AccountEnv>({
    persist: false,
    remoteBindings: false,
    envFiles: [],
  });
  for (const file of (await readdir('migrations')).sort())
    for (const statement of (await readFile(`migrations/${file}`, 'utf8'))
      .replace(/--.*$/gm, '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean))
      await proxy.env.DB.prepare(statement).run();
  siteEnv = env = {
    ...proxy.env,
    ACCOUNTS: 'on',
    AUTH_URL: SITE,
    EMAIL_FROM: 'Nautavo <no-reply@example.com>',
    BETTER_AUTH_SECRET: 'b7d9c1f04e6a2385d0c4f1a9e7b3265c8d1f0a4e9b6c3d2a',
    RESEND_API_KEY: 're_test',
    TURNSTILE_SECRET_KEY: 'turnstile-secret',
    RATE_LIMIT_KEY: 'rate-limit-secret',
  };
  realFetch = globalThis.fetch;
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url === RESEND_URL) {
      if (mocks.resendStatus !== 200)
        return Response.json(
          { name: 'daily_quota_exceeded' },
          { status: mocks.resendStatus },
        );
      sent.push(JSON.parse(init?.body as string) as (typeof sent)[number]);
      return Response.json({ id: 'email' });
    }
    if (url === TURNSTILE_URL) {
      const form = new URLSearchParams(init?.body as URLSearchParams);
      turnstileForms.push(form);
      return Response.json({
        success: form.get('response') === PASS,
        hostname: mocks.turnstileHostname,
      });
    }
    return realFetch(input, init);
  };
}

export async function stopAccounts(): Promise<void> {
  await settled();
  if (realFetch) globalThis.fetch = realFetch;
  await proxy?.dispose();
}

/** Empties every table and the mocks' records between tests. */
export async function resetAccounts(): Promise<void> {
  await settled();
  sent.length = 0;
  turnstileForms.length = 0;
  env = siteEnv;
  mocks.resendStatus = 200;
  mocks.turnstileHostname = new URL(SITE).hostname;
  background.length = 0;
  for (const table of [
    'sync_part',
    'sync_entry',
    'sync_state',
    'sync_meta',
    'session',
    'account',
    'verification',
    'user',
    'rate_limit',
    'daily_count',
  ])
    await env.DB.prepare(`DELETE FROM "${table}"`).run();
}

/** Answers as the preview's Worker, until `resetAccounts`. */
export const usePreview = () => void (env = onPreview(env));

/** A request to the site's Worker (or `by` another entry), from `ip`, as the browser sends it. */
export async function ask(
  path: string,
  options: {
    body?: object | string;
    headers?: Record<string, string>;
    method?: string;
    ip?: string;
    cookie?: string;
    on?: AccountEnv | Partial<AccountEnv>;
    by?: typeof worker;
  } = {},
): Promise<Response> {
  const answer = answerOf(path, options);
  underway.add(answer);
  try {
    return await answer;
  } finally {
    underway.delete(answer);
  }
}
async function answerOf(
  path: string,
  options: Parameters<typeof ask>[1] = {},
): Promise<Response> {
  const body =
    typeof options.body === 'string'
      ? options.body
      : options.body && JSON.stringify(options.body);
  const response = await (options.by ?? worker).fetch(
    new Request(`${SITE}${path}`, {
      method: options.method ?? (body !== undefined ? 'POST' : 'GET'),
      headers: {
        Origin: SITE,
        'cf-connecting-ip': options.ip ?? '203.0.113.7',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.cookie ? { Cookie: options.cookie } : {}),
        ...options.headers,
      },
      ...(body !== undefined ? { body } : {}),
    }),
    options.on ?? env,
    ctx,
  );
  await Promise.all(background);
  return response;
}
export const askCode = (
  email: string,
  token: string | null = PASS,
  ip?: string,
) =>
  ask('/api/auth/email-otp/send-verification-otp', {
    body: { email, type: 'sign-in' },
    headers: token ? { [TURNSTILE_HEADER]: token } : {},
    ...(ip ? { ip } : {}),
  });
/** Lets the minute after a code pass, so another may be sent. */
export const passCodeWait = () =>
  env.DB.prepare('UPDATE rate_limit SET started = started - 60000').run();
/** The code of the last email sent. */
export const lastCode = () => /\b(\d{6})\b/.exec(sent.at(-1)!.text)![1];
/** The email of the code 012345, as Resend is asked to send it. */
export async function emailOf(why: CodeFor, language: Language) {
  const { EMAIL_FROM, RESEND_API_KEY } = env;
  await sendCode(
    RESEND_API_KEY,
    EMAIL_FROM,
    'ana@example.com',
    '012345',
    language,
    SITE,
    why,
  );
  return sent.at(-1)!;
}
/** Asks for a code to delete the account signed in with `cookie`. */
export const askDeletionCode = (
  cookie: string,
  {
    email = 'ana@example.com',
    token = PASS,
    language = 'en-US',
    on,
  }: {
    email?: string | undefined;
    token?: string | null;
    language?: string;
    on?: typeof env;
  } = {},
) =>
  ask(DELETION_CODE_PATH, {
    body: { email },
    cookie,
    headers: {
      ...(token ? { [TURNSTILE_HEADER]: token } : {}),
      'Accept-Language': language,
    },
    ...(on ? { on } : {}),
  });
/** Confirms the deletion's code: what the Worker answers. */
export const confirmDeletion = (cookie: string, code: string, on = env) =>
  ask(DELETION_CONFIRM_PATH, { body: { code }, cookie, on });
/** The deletion's final step, with `authorization` if any. */
export const deleteWith = (cookie: string, authorization?: string) =>
  ask(DELETION_PATH, {
    body: authorization === undefined ? {} : { authorization },
    cookie,
  });
export const signIn = (email: string, otp: string) =>
  ask('/api/auth/sign-in/email-otp', { body: { email, otp } });
/** Signs in with a fresh code, a minute after any other; the session cookie. */
export async function signedIn(email = 'ana@example.com'): Promise<string> {
  await passCodeWait();
  const code = await askCode(email);
  if (code.status !== 200) throw new Error(`Code refused: ${code.status}`);
  const response = await signIn(email, lastCode());
  if (response.status !== 200)
    throw new Error(`Sign-in refused: ${response.status}`);
  return response.headers.get('Set-Cookie')!.split(';')[0];
}
/** The id of the account last signed in. */
export const userId = async () =>
  (await env.DB.prepare(
    'SELECT id FROM "user" ORDER BY createdAt DESC LIMIT 1',
  ).first<{ id: string }>())!.id;
export const count = async (table: string): Promise<number> =>
  (await env.DB.prepare(`SELECT count(*) AS n FROM "${table}"`).first<{
    n: number;
  }>())!.n;
