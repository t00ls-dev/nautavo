// The account routes of the Worker (docs/ACCOUNTS.md): Better Auth under
// /api/auth for the paths the sign-in by email code uses, behind the limits
// and Turnstile, and /api/account for the sync of saved routes and favorites
// and the export of the account's data.
import type { AccountEnv, ExecutionContext } from './account-env.ts';
import { AUTH_PATH, EXPORT_PATH, TURNSTILE_HEADER } from './account-format.ts';
import { createAuth, emailKeys, exportKey, syncKey } from './auth.ts';
import { isDevelopment } from './dev-mode.ts';
import { emailLanguage, sendCode } from './account-email.ts';
import { consume, LIMITS, type Rule } from './rate-limit.ts';
import { SYNC_PATH } from './sync-format.ts';
import { syncChanges, syncedEntries, syncPage } from './sync-server.ts';
import { LIBRARY_FORMAT } from './library-format.ts';

/** Better Auth's paths that are open: sign-in by code, session, sign-out, deletion. */
const OPEN_PATHS = new Set([
  '/email-otp/send-verification-otp',
  '/sign-in/email-otp',
  '/get-session',
  '/sign-out',
  '/delete-user',
]);
/** Cloudflare's Turnstile check (docs/SERVICES.md). */
export const TURNSTILE_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(body, { status, headers });
const refused = (message: string, status: number, retryAfter?: number) =>
  json(
    { message },
    status,
    retryAfter ? { 'Retry-After': String(retryAfter) } : {},
  );

/** Cloudflare's test secret keys, which always answer for `example.com`
 * (docs/SERVICES.md); only local machines use them. */
const TEST_SECRET = /^[0-9]x0+AA$/;
const TEST_HOSTNAME = 'example.com';

/**
 * Whether Turnstile accepts `token` for the site's own host (`AUTH_URL`), so
 * a token passed on another site with the same key is refused; the IP
 * address is not sent.
 */
async function turnstile(secret: string, token: string | null, site: string) {
  if (!token) return false;
  const response = await fetch(TURNSTILE_URL, {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) return false;
  const answer = (await response.json()) as {
    success?: unknown;
    hostname?: unknown;
  };
  const host = TEST_SECRET.test(secret)
    ? TEST_HOSTNAME
    : new URL(site).hostname;
  return answer.success === true && answer.hostname === host;
}

/** The email address of a code request, normalized, or null. */
async function codeRequest(request: Request) {
  try {
    const body = (await request.clone().json()) as {
      email?: unknown;
      type?: unknown;
    };
    return typeof body.email === 'string' && body.type === 'sign-in'
      ? body.email.trim().toLowerCase()
      : null;
  } catch {
    return null;
  }
}

/**
 * Answers an account request. A code is sent only within the connection's
 * limit, with a Turnstile pass, and then within the address's limit, in that
 * order, so nobody can spend another's codes without passing Turnstile. The
 * development mode has no request limit, and every other check.
 */
export async function handleAccount(
  request: Request,
  env: AccountEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  const url = new URL(request.url);
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
  const limit = async (key: string, rule: Rule) => {
    if (isDevelopment(env.ENV)) return null;
    const verdict = await consume(env.DB, env.RATE_LIMIT_KEY, key, rule);
    return verdict.allowed
      ? null
      : refused('Too many requests.', 429, verdict.retryAfter ?? undefined);
  };
  let outgoing: { email: string; code: string } | undefined;
  const auth = createAuth(env, ctx, (email, code) => {
    outgoing = { email, code };
  });
  if (url.pathname === EXPORT_PATH) {
    if (request.method !== 'GET')
      return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return refused('Sign in first.', 401);
    const refusal = await limit(exportKey(session.user.id), LIMITS.export);
    if (refusal) return refusal;
    return json(await accountData(env, session.user), 200, {
      'Content-Disposition': 'attachment; filename="nautavo-account.json"',
    });
  }
  if (url.pathname === SYNC_PATH) {
    const write = request.method === 'POST';
    if (!write && request.method !== 'GET')
      return new Response(null, {
        status: 405,
        headers: { Allow: 'GET, POST' },
      });
    // Changes come only from the site itself, as Better Auth asks of its own.
    if (write && request.headers.get('Origin') !== new URL(env.AUTH_URL).origin)
      return refused('Not allowed.', 403);
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return refused('Sign in first.', 401);
    const account = session.user.id;
    const refusal = await limit(syncKey(account), LIMITS.sync);
    if (refusal) return refusal;
    return write
      ? syncChanges(env.DB, account, request)
      : syncPage(env.DB, account, url);
  }
  const path = url.pathname.slice(AUTH_PATH.length);
  if (!url.pathname.startsWith(`${AUTH_PATH}/`) || !OPEN_PATHS.has(path))
    return refused('Not found.', 404);
  if (path === '/email-otp/send-verification-otp') {
    const email = await codeRequest(request);
    if (!email) return refused('Ask for a sign-in code.', 400);
    const refusal =
      (await limit(`code-ip:${ip}`, LIMITS.codeIp)) ??
      ((await turnstile(
        env.TURNSTILE_SECRET_KEY,
        request.headers.get(TURNSTILE_HEADER),
        env.AUTH_URL,
      ))
        ? null
        : refused('Turnstile did not pass.', 403)) ??
      (await limit(emailKeys(email)[0], LIMITS.codeEmail));
    if (refusal) return refusal;
  }
  const response = await auth.handler(request);
  if (!outgoing || !response.ok) return response;
  // Awaited: every address gets a code, so the wait tells nothing about
  // accounts, and an email Resend refuses (its daily quota) is said.
  try {
    await sendCode(
      env.RESEND_API_KEY,
      env.EMAIL_FROM,
      outgoing.email,
      outgoing.code,
      emailLanguage(request.headers.get('accept-language')),
      env.AUTH_URL,
    );
  } catch {
    return refused('The code could not be sent. Try again later.', 503);
  }
  return response;
}

/**
 * Everything the account holds: the account, its sessions and the synced
 * saved routes and favorites as the device sent them (the Worker never
 * decompresses them; the app makes a readable backup of its own copies).
 */
async function accountData(
  env: AccountEnv,
  user: { id: string; email: string; createdAt: Date },
) {
  const sessions = await env.DB.prepare(
    'SELECT createdAt, expiresAt FROM session WHERE userId = ?1 ORDER BY createdAt',
  )
    .bind(user.id)
    .all<{ createdAt: string; expiresAt: string }>();
  return {
    exportedAt: new Date().toISOString(),
    account: { email: user.email, createdAt: user.createdAt.toISOString() },
    sessions: sessions.results,
    synced: {
      encoding: `${LIBRARY_FORMAT} entry as JSON, raw DEFLATE, base64url`,
      entries: await syncedEntries(env.DB, user.id),
    },
  };
}
