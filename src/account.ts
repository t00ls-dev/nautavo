// The account routes of the Worker (docs/ACCOUNTS.md): Better Auth under
// /api/auth for the paths the sign-in by email code uses, behind the limits
// and Turnstile, and /api/account for the sync of saved routes and favorites,
// the export of the account's data and its deletion.
import type { AccountEnv, ExecutionContext } from './account-env.ts';
import {
  confirmDeletionCode,
  deleteAccount,
  keepDeletionCode,
  newDeletionCode,
  type CodeRefusal,
} from './account-deletion.ts';
import {
  AUTH_PATH,
  CODE_WAIT,
  CODE_WAIT_HEADER,
  DELETION_CODE_PATH,
  DELETION_CONFIRM_PATH,
  DELETION_EXPIRED,
  DELETION_PATH,
  EXPORT_PATH,
  TURNSTILE_HEADER,
} from './account-format.ts';
import {
  codeKey,
  codeWaitKey,
  createAuth,
  exportKey,
  syncKey,
} from './auth.ts';
import { isDevelopment } from './dev-mode.ts';
import { emailLanguage, sendCode, type CodeFor } from './account-email.ts';
import { consume, forget, LIMITS, restart, type Rule } from './rate-limit.ts';
import { SYNC_PATH } from './sync-format.ts';
import { syncChanges, syncedEntries, syncPage } from './sync-server.ts';
import { LIBRARY_FORMAT } from './library-format.ts';

/** Better Auth's paths that are open: sign-in by code, session, sign-out. The
 * deletion is not its own (src/account-deletion.ts). */
const OPEN_PATHS = new Set([
  '/email-otp/send-verification-otp',
  '/sign-in/email-otp',
  '/get-session',
  '/sign-out',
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
/** A refusal the app tells apart by `code`, as Better Auth's. */
const refusedAs = (
  code: CodeRefusal | typeof DELETION_EXPIRED,
  status: number,
) => json({ code, message: 'Not accepted.' }, status);
/** The string under `name` in a request's JSON body, or ''. */
async function bodyText(request: Request, name: string): Promise<string> {
  const body = (await request.json().catch(() => undefined)) as
    Record<string, unknown> | null | undefined;
  const value = body?.[name];
  return typeof value === 'string' ? value : '';
}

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

/** Whether the site itself asks: changes come only from it, as Better Auth
 * asks of its own. */
const fromSite = (request: Request, env: AccountEnv) =>
  request.headers.get('Origin') === new URL(env.AUTH_URL).origin;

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
 * order, so nobody can spend another's codes without passing Turnstile, and
 * one minute after the last one sent there for the same purpose (`spaced`). The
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
  /** Whether a code may be asked for here: null, or the refusal. */
  const checkRefusal = async () =>
    (await limit(`code-ip:${ip}`, LIMITS.codeIp)) ??
    ((await turnstile(
      env.TURNSTILE_SECRET_KEY,
      request.headers.get(TURNSTILE_HEADER),
      env.AUTH_URL,
    ))
      ? null
      : refused('Turnstile did not pass.', 403));
  /** Whether `email` may get one more code: null, or the refusal. */
  const addressRefusal = (email: string) =>
    limit(codeKey(email), LIMITS.codeEmail);
  /** Emails `code`, awaited: null, or the refusal (Resend's quota spent). */
  const mailRefusal = async (email: string, code: string, why: CodeFor) => {
    try {
      await sendCode(
        env.RESEND_API_KEY,
        env.EMAIL_FROM,
        email,
        code,
        emailLanguage(request.headers.get('accept-language')),
        env.AUTH_URL,
        why,
      );
      return null;
    } catch {
      return refused('The code could not be sent. Try again later.', 503);
    }
  };
  /**
   * Sends a code to `email` with `send`, unless one for the same purpose
   * (`why`) went to it less than a minute ago: the last one then stays good,
   * and nothing is counted against the address. The minute is taken before
   * sending, so of requests at once only one sends; it counts from the email
   * sent, and a code not sent gives it back.
   */
  const spaced = async (
    email: string,
    why: CodeFor,
    send: () => Promise<Response>,
  ) => {
    if (isDevelopment(env.ENV)) return send();
    const key = codeWaitKey(email, why);
    const { window } = LIMITS.codeWait;
    const { allowed, retryAfter } = await consume(
      env.DB,
      env.RATE_LIMIT_KEY,
      key,
      LIMITS.codeWait,
    );
    if (!allowed)
      return json({ code: CODE_WAIT, message: 'A code was just sent.' }, 429, {
        'Retry-After': String(retryAfter ?? window),
      });
    let response: Response | undefined;
    try {
      response = await send();
    } finally {
      // Failing here, the minute taken before sending stands.
      await (
        response?.ok
          ? restart(env.DB, env.RATE_LIMIT_KEY, key)
          : forget(env.DB, env.RATE_LIMIT_KEY, [key])
      ).catch(() => undefined);
    }
    if (!response.ok) return response;
    const answer = new Response(response.body, response);
    answer.headers.set(CODE_WAIT_HEADER, String(window));
    return answer;
  };
  /** Lets Better Auth answer, then emails the code it made, if any. */
  const answered = async () => {
    const response = await auth.handler(request);
    if (!outgoing || !response.ok) return response;
    // Awaited: every address gets a code, so the wait tells nothing about
    // accounts, and an email Resend refuses (its daily quota) is said.
    return (
      (await mailRefusal(outgoing.email, outgoing.code, 'sign-in')) ?? response
    );
  };
  if (
    url.pathname === DELETION_CODE_PATH ||
    url.pathname === DELETION_CONFIRM_PATH ||
    url.pathname === DELETION_PATH
  ) {
    if (request.method !== 'POST')
      return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    if (!fromSite(request, env)) return refused('Not allowed.', 403);
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return refused('Sign in first.', 401);
    const owner = {
      account: session.user.id,
      email: session.user.email,
      session: session.session.id,
    };
    if (url.pathname === DELETION_CODE_PATH) {
      // The page says whose account it shows; signed in to another one since,
      // as in another tab, no code goes to an address it does not show.
      if ((await bodyText(request, 'email')) !== owner.email)
        return refused('Sign in first.', 401);
      const refusal = await checkRefusal();
      if (refusal) return refusal;
      return spaced(owner.email, 'deletion', async () => {
        const limited = await addressRefusal(owner.email);
        if (limited) return limited;
        const code = newDeletionCode();
        // Kept only once sent: until then the last one still works.
        const unsent = await mailRefusal(owner.email, code, 'deletion');
        if (unsent) return unsent;
        await keepDeletionCode(env, owner, code);
        return json({ success: true });
      });
    }
    if (url.pathname === DELETION_CONFIRM_PATH) {
      const refusal = await limit(`delete-ip:${ip}`, LIMITS.signInIp);
      if (refusal) return refusal;
      const answer = await confirmDeletionCode(
        env,
        owner,
        await bodyText(request, 'code'),
      );
      return 'refusal' in answer
        ? refusedAs(answer.refusal, 400)
        : json(answer);
    }
    const authorization = await bodyText(request, 'authorization');
    if (!(await deleteAccount(env, owner, authorization)))
      return refusedAs(DELETION_EXPIRED, 403);
    // The session went with the account; its cookie goes from this browser.
    const ended = await auth.api
      .signOut({ headers: request.headers, asResponse: true })
      .catch(() => null);
    const answer = json({ success: true });
    for (const cookie of ended?.headers.getSetCookie() ?? [])
      answer.headers.append('Set-Cookie', cookie);
    return answer;
  }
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
    if (write && !fromSite(request, env)) return refused('Not allowed.', 403);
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
    const refusal = await checkRefusal();
    if (refusal) return refusal;
    return spaced(
      email,
      'sign-in',
      async () => (await addressRefusal(email)) ?? answered(),
    );
  }
  return answered();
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
