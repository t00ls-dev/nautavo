// The account's requests from the page (docs/ACCOUNTS.md): a code by
// email, the sign-in, the sign-out, the export and the deletion, each to the
// site's own routes with the session cookie, and what their answers mean,
// as English source text (src/i18n.ts). Settings shows them
// (src/account-ui.ts).
import { AUTH_PATH, EXPORT_PATH, TURNSTILE_HEADER } from './account-format';
import { request } from './http';
import { getLanguage } from './i18n';
import { libraryHeader } from './library-format';
import { retryIn } from './open-meteo';
import { portable } from './saved-routes';
import type { SyncEntry } from './sync-format';
import { readSynced } from './sync';
import { turnstilePass, type VisibleCheck } from './turnstile';

/** The deadline of an account request. */
const DEADLINE_MS = 30_000;
/** What an account request without a connection says, as elsewhere. */
const OFFLINE = 'This needs a connection. Try again when you are back online.';
/** The longest wait an answer is believed to ask for, in seconds: a day,
 * well over any limit of the Worker's (src/rate-limit.ts). */
const LONGEST_WAIT = 24 * 60 * 60;

/** The request left but no answer came back (a lost connection, the
 * deadline): what it did on the Worker is not known. */
export const NO_ANSWER = 'NO_ANSWER';

/** An account request that failed, with what to tell the person. */
export class AccountError extends Error {
  constructor(
    message: string,
    /** Better Auth's error code, when it gave one. */
    readonly code?: string,
    /** The answer's status, when there was one. */
    readonly status?: number,
    /** How long a limit reached asks to wait, in ms, when it says so. */
    readonly wait?: number,
  ) {
    super(message);
    this.name = 'AccountError';
  }
}

/**
 * How long a refused request is asked to wait, in ms, or null when the answer
 * does not say it in whole seconds: the Worker's own limits send
 * `Retry-After`, Better Auth's `X-Retry-After`.
 */
export function retryWait(headers: Headers): number | null {
  for (const name of ['Retry-After', 'X-Retry-After']) {
    const value = headers.get(name) ?? '';
    const seconds = /^\d+$/.test(value) ? Number(value) : 0;
    if (seconds > 0 && seconds <= LONGEST_WAIT) return seconds * 1000;
  }
  return null;
}

/** What a limit reached is said to be, before when to try again. */
const TOO_MANY = 'Too many attempts.';
export const TOO_MANY_CODES = 'Too many codes were requested.';

/** What a refused answer means, as source text; `limited` is what a limit
 * reached (429) says before when to try again, known only with `wait`. */
export function refusal(
  status: number,
  code: string | undefined,
  wait: number | null,
  limited = TOO_MANY,
): string {
  if (code === 'INVALID_OTP') return 'Wrong code. Check it and try again.';
  if (code === 'OTP_EXPIRED')
    return 'This code has expired. Ask for a new one.';
  if (code === 'TOO_MANY_ATTEMPTS')
    return 'Too many tries. Ask for a new code.';
  if (status === 429)
    return `${limited} ${wait === null ? 'Try again later.' : retryIn(wait)}`;
  if (status === 401) return 'Your session ended. Sign in again.';
  if (status === 403) return 'The check did not pass. Try again.';
  if (status === 503) return 'The code could not be sent. Try again later.';
  return 'Something went wrong. Try again.';
}

/** Asks one of the account's routes; a failure throws an `AccountError`. */
async function call(
  path: string,
  body?: object,
  headers: Record<string, string> = {},
  limited?: string,
): Promise<Response> {
  if (!navigator.onLine) throw new AccountError(OFFLINE);
  let response: Response;
  try {
    response = await request(path, DEADLINE_MS, {
      session: true,
      noStore: true,
      ...(body !== undefined
        ? {
            body: JSON.stringify(body),
            headers: { 'Content-Type': 'application/json', ...headers },
          }
        : {}),
    });
  } catch {
    throw new AccountError(
      navigator.onLine ? 'Something went wrong. Try again.' : OFFLINE,
      NO_ANSWER,
    );
  }
  if (response.ok) return response;
  const answer = (await response.json().catch(() => undefined)) as
    { code?: unknown } | undefined;
  const code = typeof answer?.code === 'string' ? answer.code : undefined;
  const wait = response.status === 429 ? retryWait(response.headers) : null;
  throw new AccountError(
    refusal(response.status, code, wait, limited),
    code,
    response.status,
    wait ?? undefined,
  );
}

/**
 * Sends a sign-in code to `email`, in the page's language, with a
 * Turnstile pass: from `check`, the sheet's widget in view, or else from a
 * widget in `check` that shows only when Cloudflare asks something. The pass
 * may take a while; `sending` is called once it is there and the code is
 * asked for.
 */
export async function askCode(
  email: string,
  check: HTMLElement | Pick<VisibleCheck, 'pass'>,
  sending: () => void = () => undefined,
): Promise<void> {
  if (!navigator.onLine) throw new AccountError(OFFLINE);
  let token: string;
  try {
    token = await (check instanceof HTMLElement
      ? turnstilePass(check)
      : check.pass());
  } catch {
    throw new AccountError('The check did not pass. Try again.');
  }
  sending();
  await call(
    `${AUTH_PATH}/email-otp/send-verification-otp`,
    { email, type: 'sign-in' },
    {
      [TURNSTILE_HEADER]: token,
      'Accept-Language': getLanguage() === 'pt' ? 'pt-BR' : 'en',
    },
    TOO_MANY_CODES,
  );
}

/** Signs in with the code sent to `email`; the account's id and address. */
export async function signIn(
  email: string,
  otp: string,
): Promise<{ id: string; email: string }> {
  const response = await call(`${AUTH_PATH}/sign-in/email-otp`, { email, otp });
  const { user } = (await response.json()) as {
    user: { id: string; email: string };
  };
  return { id: user.id, email: user.email };
}

/** Ends the session on the Worker. */
export const signOut = () => call(`${AUTH_PATH}/sign-out`, {});

/** Deletes the account; Better Auth says SESSION_EXPIRED for a sign-in
 * older than 15 minutes. Resolves only on the Worker's word that it is
 * gone; an answer that does not say so counts as no answer. */
export async function deleteAccount(): Promise<void> {
  const response = await call(`${AUTH_PATH}/delete-user`, {});
  const answer = (await response.json().catch(() => undefined)) as
    { success?: unknown } | undefined;
  if (answer?.success !== true)
    throw new AccountError('Something went wrong. Try again.', NO_ANSWER);
}

/** What the Worker's export holds (src/account.ts). */
interface AccountExport {
  exportedAt: string;
  account: { email: string; createdAt: string };
  sessions: { createdAt: string; expiresAt: string }[];
  synced: { encoding: string; entries: SyncEntry[] };
}

/** The account's data as a file, and how many of its entries this version
 * could not read. */
export interface AccountFile {
  text: string;
  unreadable: number;
}

/**
 * The account's export made readable: the account and its sessions, then
 * its saved routes and favorites decompressed here, as a backup holds them
 * (so the file imports as one), and its deletion marks. An entry that does
 * not read here is kept as the account stores it, under `unreadable`, so
 * the file never leaves one out.
 */
export function readableExport(data: AccountExport): AccountFile {
  const routes: unknown[] = [];
  const favorites: unknown[] = [];
  const deleted: { id: string; kind: string; changedAt: string }[] = [];
  const unreadable: SyncEntry[] = [];
  for (const entry of data.synced.entries) {
    if (entry.deleted) {
      deleted.push({
        id: entry.id,
        kind: entry.kind,
        changedAt: entry.changedAt,
      });
      continue;
    }
    const read = readSynced(entry).entry;
    if (!read) {
      unreadable.push(entry);
      continue;
    }
    (entry.kind === 'route' ? routes : favorites).push(portable(read));
  }
  const text = JSON.stringify(
    {
      ...libraryHeader(),
      account: data.account,
      sessions: data.sessions,
      routes,
      favorites,
      deleted,
      ...(unreadable.length
        ? {
            unreadable: {
              encoding: data.synced.encoding,
              entries: unreadable,
            },
          }
        : {}),
    },
    null,
    2,
  );
  return { text, unreadable: unreadable.length };
}

/** The account's data, readable. */
export async function exportAccount(): Promise<AccountFile> {
  const response = await call(EXPORT_PATH);
  return readableExport((await response.json()) as AccountExport);
}
