// The account's requests from the page (docs/ACCOUNTS.md): a code by
// email, the sign-in, the sign-out, the export and the deletion, each to the
// site's own routes with the session cookie, and what their answers mean,
// as English source text (src/i18n.ts). My account shows them
// (src/app/account/sign-in.ts).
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
} from './account-format';
import { retryIn } from './open-meteo-budget';
import { request } from './http';
import { getLanguage } from './i18n';
import { libraryHeader } from './library-format';
import { portable } from './saved-routes';
import type { SyncEntry } from './sync-format';
import { readSynced } from './sync';
import type { ReadyCheck } from './turnstile';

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
export const retryWait = (headers: Headers) =>
  waitIn(headers, 'Retry-After', 'X-Retry-After');

/** The wait, in ms, that the first of the headers `names` gives in whole
 * seconds, or null. */
function waitIn(headers: Headers, ...names: string[]): number | null {
  for (const name of names) {
    const value = headers.get(name) ?? '';
    const seconds = /^\d+$/.test(value) ? Number(value) : 0;
    if (seconds > 0 && seconds <= LONGEST_WAIT) return seconds * 1000;
  }
  return null;
}

/** What a limit reached is said to be, before when to try again. */
const TOO_MANY = 'Too many attempts.';
/** What a failure with nothing more to say says. */
export const FAILED = 'Something went wrong. Try again.';
export const TOO_MANY_CODES = 'Too many codes were requested.';

/** What a refused answer means, as source text; `limited` is what a limit
 * reached (429) says before when to try again, known only with `wait`. */
export function refusal(
  status: number,
  code: string | undefined,
  wait: number | null,
  limited = TOO_MANY,
): string {
  if (code === DELETION_EXPIRED)
    return 'The confirmation expired. Ask for a new code.';
  if (code === 'INVALID_OTP') return 'Wrong code. Check it and try again.';
  if (code === 'OTP_EXPIRED')
    return 'This code has expired. Ask for a new one.';
  if (code === 'TOO_MANY_ATTEMPTS')
    return 'Too many tries. Ask for a new code.';
  if (code === CODE_WAIT)
    return 'A code was sent to this email less than a minute ago.';
  if (status === 429)
    return `${limited} ${wait === null ? 'Try again later.' : retryIn(wait)}`;
  if (status === 401) return 'Your session ended. Sign in again.';
  if (status === 403) return 'The check did not pass. Try again.';
  if (status === 503) return 'The code could not be sent. Try again later.';
  return FAILED;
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
    throw new AccountError(navigator.onLine ? FAILED : OFFLINE, NO_ANSWER);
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
 * Asks `path` for a code to `email`, in the page's language, with a
 * Turnstile pass: from `check` when it has one ready, or else from a widget
 * made in `check` for this code. The pass
 * may take a while; `sending` is called once it is there and the code is
 * asked for. Resolves, once the code is sent, with how long another one to
 * this address has to wait, in ms, or null where there is no such wait.
 */
async function askCodeAt(
  path: string,
  body: { email: string; type?: string },
  check: Pick<ReadyCheck, 'pass'>,
  sending: () => void,
): Promise<number | null> {
  if (!navigator.onLine) throw new AccountError(OFFLINE);
  let token: string;
  try {
    token = await check.pass();
  } catch {
    throw new AccountError('The check did not pass. Try again.');
  }
  sending();
  const { headers } = await call(
    path,
    body,
    {
      [TURNSTILE_HEADER]: token,
      'Accept-Language': getLanguage() === 'pt' ? 'pt-BR' : 'en',
    },
    TOO_MANY_CODES,
  );
  return waitIn(headers, CODE_WAIT_HEADER);
}

/** Sends a sign-in code to `email` (`askCodeAt`). */
export const askCode = (
  email: string,
  check: Pick<ReadyCheck, 'pass'>,
  sending: () => void,
) =>
  askCodeAt(
    `${AUTH_PATH}/email-otp/send-verification-otp`,
    { email, type: 'sign-in' },
    check,
    sending,
  );

/** Sends the signed-in account, at `email`, a code for its deletion alone
 * (`askCodeAt`). */
export const askDeletionCode = (
  email: string,
  check: Pick<ReadyCheck, 'pass'>,
  sending: () => void,
) => askCodeAt(DELETION_CODE_PATH, { email }, check, sending);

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

/** What `response` says under `name`; an answer that does not say it counts
 * as no answer. */
async function answered(response: Response, name: string): Promise<unknown> {
  const answer = (await response.json().catch(() => undefined)) as
    Record<string, unknown> | null | undefined;
  const value = answer?.[name];
  if (!value) throw new AccountError(FAILED, NO_ANSWER);
  return value;
}

/** Confirms the deletion's code, which deletes nothing: the authorization
 * its final step takes, for this session alone and a few minutes. */
export async function confirmDeletionCode(code: string): Promise<string> {
  const response = await call(DELETION_CONFIRM_PATH, { code });
  return String(await answered(response, 'authorization'));
}

/** Deletes the account with `authorization`. Resolves only on the Worker's
 * word that it is gone. */
export async function deleteAccount(authorization: string): Promise<void> {
  await answered(await call(DELETION_PATH, { authorization }), 'success');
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
