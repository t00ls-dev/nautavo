// The device's side of the sync of saved routes and favorites with the optional
// account (docs/ACCOUNTS.md; src/sync-format.ts): while a sign-in is
// current, the account's changes are read and applied, then the entries changed
// here are sent, the latest write of each entry winning. Entries are compressed
// here and checked here when they arrive, like a backup; the Worker never reads
// them. A sign-in in My account turns it on, and Sync now there asks for one
// (src/app/account/sign-in.ts).
import { deflateSync, Inflate, strFromU8, strToU8 } from 'fflate';
import { fromBase64Url, toBase64Url } from './core';
import { REPEAT_MS } from './dom';
import { request, ServerError } from './http';
import { onlineAttempt } from './offline';
import {
  applyRechecked,
  applySynced,
  bindDuringSync,
  confirmSent,
  endSyncSession,
  libraryChanges,
  markSynced,
  nothingWaits,
  pendingEntries,
  portable,
  readFavorite,
  readRoute,
  recordAnswers,
  recordSpace,
  sameSignIn,
  syncAccount,
  type AbsentEntry,
  type LibraryRow,
  type NotOnAccount,
  type SyncAccount,
  type SyncAnswer,
  type SyncedChange,
  type UnreadEntry,
} from './saved-routes';
import {
  base64Bytes,
  ENTRY_BYTES,
  PAGE_BYTES,
  PUSH_CHANGES,
  readSpace,
  SYNC_PATH,
  type SyncEntry,
  type SyncKind,
  type SyncPage,
  type SyncReply,
} from './sync-format';

/** The longest an entry may be once decompressed, as for a backup: a body
 * that inflates without end is dropped. */
const ENTRY_JSON_BYTES = 50_000_000;
/** How much of a body is inflated at a time, so a dropped one stops early. */
const INFLATE_STEP = 64 * 1024;
/** How long after a change made here the sync starts, so edits group. */
const SETTLE_MS = 2_000;
/** A page shown again after this long reads the account's changes. */
const STALE_MS = 10 * 60_000;
/** The deadline of a sync request. */
const DEADLINE_MS = 30_000;
/** The most pages a page load reads again for entries that did not read. */
const RECHECKS = 3;

/** An entry of this device as the account receives it. */
export function syncEntry(kind: SyncKind, row: LibraryRow): SyncEntry {
  if ('deleted' in row)
    return { id: row.id, kind, changedAt: row.changedAt, deleted: true };
  const json = JSON.stringify(portable(row));
  return {
    id: row.id,
    kind,
    changedAt: row.changedAt,
    deleted: false,
    body: toBase64Url(deflateSync(strToU8(json))),
  };
}

/** A body's JSON text, or null when it does not inflate within the limit. */
function inflated(body: string): string | null {
  const bytes = fromBase64Url(body);
  const chunks: Uint8Array[] = [];
  let size = 0;
  const inflate = new Inflate((chunk) => {
    size += chunk.length;
    if (size <= ENTRY_JSON_BYTES) chunks.push(chunk);
  });
  for (let at = 0; at < bytes.length && size <= ENTRY_JSON_BYTES;) {
    const next = Math.min(at + INFLATE_STEP, bytes.length);
    inflate.push(bytes.subarray(at, next), next === bytes.length);
    at = next;
  }
  if (size > ENTRY_JSON_BYTES) return null;
  const all = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.length;
  }
  return strFromU8(all);
}

/**
 * A change from the account, read and checked as a backup's entry is; one
 * that does not read, or names another id, comes without its entry, so the
 * device keeps its own copy.
 */
export function readSynced(entry: SyncEntry): SyncedChange {
  const change = {
    kind: entry.kind,
    id: entry.id,
    changedAt: entry.changedAt,
    deleted: entry.deleted,
  };
  if (entry.deleted || !entry.body) return change;
  try {
    const text = inflated(entry.body);
    if (text === null) return change;
    const now = new Date().toISOString();
    const read =
      entry.kind === 'route'
        ? readRoute(JSON.parse(text), now)
        : readFavorite(JSON.parse(text), now);
    return read.id === entry.id ? { ...change, entry: read } : change;
  } catch {
    return change;
  }
}

/**
 * Groups changes into requests: at most `PUSH_CHANGES` each and
 * `PAGE_BYTES` of entries, besides one larger entry alone.
 */
export function batches<T extends { entry: SyncEntry }>(changes: T[]): T[][] {
  const groups: T[][] = [];
  let group: T[] = [];
  let bytes = 0;
  for (const change of changes) {
    const size = change.entry.body ? base64Bytes(change.entry.body) : 0;
    if (
      group.length &&
      (group.length >= PUSH_CHANGES || bytes + size > PAGE_BYTES)
    ) {
      groups.push(group);
      group = [];
      bytes = 0;
    }
    group.push(change);
    bytes += size;
  }
  if (group.length) groups.push(group);
  return groups;
}

/** Asks the account's sync route; an expired session turns syncing off,
 * unless another sign-in took its place meanwhile. */
async function call<T>(url: string, body?: string): Promise<T> {
  const asked = await syncAccount();
  const response = await request(url, DEADLINE_MS, {
    session: true,
    noStore: true,
    ...(body !== undefined ? { body } : {}),
  });
  if (response.status === 401) await endSyncSession(asked);
  if (!response.ok) throw new ServerError(response.status);
  return (await response.json()) as T;
}

/** The sign-in an exchange goes on with: a sign-out ends it, and nothing
 * more is asked. */
async function signedIn(): Promise<SyncAccount> {
  const now = await syncAccount();
  if (!now?.active) throw new Error('Signed out.');
  return now;
}

/**
 * Reads and applies the account's changes since the device's cursor, and
 * gives the account as read, at the cursor it ended at. A page is applied
 * only while the cursor is where it started; a backup restored meanwhile sets
 * it back to the start (#441), and reading goes on from there, as it does
 * from the start of another account signed in to meanwhile, whose device a
 * late page of the earlier one never changes. A sign-out meanwhile ends the
 * exchange.
 */
async function pull(): Promise<SyncAccount> {
  let account = await signedIn();
  let cursor = account.cursor;
  for (;;) {
    const page = await call<SyncPage>(
      `${SYNC_PATH}?after=${encodeURIComponent(cursor)}`,
    );
    if (page.account !== account.account) {
      const bound = await bindDuringSync(page.account, account);
      // Signed in again meanwhile: a late answer binds nothing, and reading
      // goes on from where that sign-in is.
      if (!bound) {
        account = await signedIn();
        cursor = account.cursor;
        continue;
      }
      account = bound;
      // Another account than before: read it from the start.
      if (cursor !== account.cursor) {
        cursor = account.cursor;
        continue;
      }
    }
    await applySynced(
      page.entries.map(readSynced),
      cursor,
      page.cursor,
      page.account,
    );
    account = await signedIn();
    const kept = account.cursor;
    if (account.account !== page.account || kept !== page.cursor) {
      cursor = kept;
      continue;
    }
    cursor = page.cursor;
    if (!page.more) {
      await keepSpace(page.account, page.space);
      return account;
    }
  }
}

/** Keeps the space the server gave `account` in an answer, unless the
 * answer has none (an older Worker): the last one kept stays. */
async function keepSpace(account: string, value: unknown): Promise<void> {
  const space = readSpace(value);
  if (space) await recordSpace(account, space);
}

/** Orders two cursors as the account orders its changes: by revision,
 * then by id; the empty one comes first. */
export function compareCursors(a: string, b: string): number {
  const [ra = '-1', ia = ''] = a ? a.split(':') : [];
  const [rb = '-1', ib = ''] = b ? b.split(':') : [];
  return Number(ra) - Number(rb) || (ia < ib ? -1 : ia > ib ? 1 : 0);
}

/**
 * The pages to read again at this page load for the entries that did not
 * read: at most `RECHECKS`, starting after the last one read again
 * (`after`) and going round, so every page has its turn.
 */
export function rechecks(
  unread: readonly Pick<UnreadEntry, 'from'>[],
  after?: string,
): string[] {
  const pages = [...new Set(unread.map((entry) => entry.from))].sort(
    compareCursors,
  );
  const next =
    after === undefined
      ? 0
      : pages.findIndex((from) => compareCursors(from, after) > 0);
  const start = Math.max(next, 0);
  return [...pages.slice(start), ...pages.slice(0, start)].slice(0, RECHECKS);
}

/** Whether this page has read again its pages of unread entries: once a
 * page load, since the same version reads an entry the same way. */
let rechecked = false;

/**
 * Reads again the pages of the entries that did not read, a few a page
 * load; the cursor stays where it is. A page that fails ends them for this
 * page load, its entries still unread, and passes the turn to the next, so
 * the sends go on; an ended session, a sign-out or another account's page
 * stops the exchange, and another sign-in meanwhile only these reads.
 */
async function recheck(): Promise<void> {
  if (rechecked) return;
  rechecked = true;
  const account = await signedIn();
  if (!account.account || !account.unread?.length) return;
  for (const from of rechecks(account.unread, account.recheckAfter)) {
    if (!sameSignIn(await signedIn(), account)) return;
    let page: SyncPage;
    try {
      page = await call<SyncPage>(
        `${SYNC_PATH}?after=${encodeURIComponent(from)}`,
      );
    } catch (error) {
      if (error instanceof ServerError && error.status === 401) throw error;
      await applyRechecked([], from, account.account);
      return;
    }
    if (page.account !== account.account)
      throw new Error('Another account signed in.');
    await applyRechecked(page.entries.map(readSynced), from, account.account);
  }
}

/** A saved route or favorite kept only on this device, and why. */
export interface OnlyHere {
  kind: SyncKind;
  id: string;
  name: string;
  reason: NotOnAccount;
}

/** The entries the last sync left only on this device, in page memory: a
 * refused entry stays pending and is sent again at every sync, which
 * says again what became of it. */
let onlyHere: OnlyHere[] = [];
/** The deletions it refused of entries the account holds no copy of: sent
 * again too, but nothing of them is missing there. */
let absent: AbsentEntry[] = [];

/** Why a sync left something here unconfirmed: it did not finish, for the
 * connection or the server (`failed`) or for the account's limit of requests
 * (`limited`); another tab was at it, whose result this page does not know;
 * or an entry here still waits to be sent (`changes`). */
export type SyncReason = 'failed' | 'limited' | 'other-tab' | 'changes';
/** What this page knows of its syncs: none ended yet (`pending`), the last
 * one, at `at`, left something here unconfirmed, for `reason`, or it finished
 * then, with the entries the account refused, only on this device. */
export interface SyncOutcome {
  state: 'pending' | 'unconfirmed' | 'done';
  reason?: SyncReason;
  at?: string;
  onlyHere: readonly OnlyHere[];
}
let outcome: SyncOutcome & { signIn?: string | undefined } = {
  state: 'pending',
  onlyHere: [],
};
/** The sign-in an outcome belongs to: when it was made, as the account's id
 * may come only with the first answer. */
const signInOf = (account: SyncAccount | undefined) =>
  account?.active ? (account.signedInAt ?? '') : undefined;
/** What this page's last sync for the device's current sign-in came to; a
 * time kept from an earlier page or sign-in never stands for this one. */
export const syncOutcome = (account: SyncAccount | undefined): SyncOutcome => {
  const signIn = signInOf(account);
  return signIn !== undefined && signIn === outcome.signIn
    ? outcome
    : { state: 'pending', onlyHere: [] };
};
/**
 * `syncOutcome` as this device's library is now: a sync that ended whole says
 * so only while nothing here waits, as a change another tab made and could
 * not send does. The library is read only where that is what would be said.
 */
export async function confirmedOutcome(
  account: SyncAccount | undefined,
): Promise<SyncOutcome> {
  const known = syncOutcome(account);
  if (
    known.state !== 'done' ||
    known.onlyHere.length ||
    account?.unread?.length ||
    account?.lastSync !== known.at ||
    (await nothingWaits(absent).catch(() => false))
  )
    return known;
  return { ...known, state: 'unconfirmed', reason: 'changes' };
}

/** An entry kept only here, for `reason`; a deletion mark has nothing to
 * keep, so none is listed. */
const keptHere = (
  kind: SyncKind,
  row: LibraryRow,
  reason: NotOnAccount,
): OnlyHere[] =>
  'deleted' in row ? [] : [{ kind, id: row.id, name: row.name, reason }];

/**
 * Sends the entries changed here and notes those the account did not take,
 * when the device's cursor is still where the last read ended (`read`); says
 * whether it sent them, or the account had a newer copy of any (`stale`),
 * which the next read brings, or the cursor moved (`moved`): a backup
 * restored since then, whose entries are sent only once the account has
 * been read again (#441), or another sign-in, whose account is read first.
 * A sign-out meanwhile ends the exchange, and nothing more is sent.
 */
async function push(read: SyncAccount): Promise<'sent' | 'stale' | 'moved'> {
  const refused: OnlyHere[] = [];
  const notThere: AbsentEntry[] = [];
  const known = await signedIn();
  const unread = known.unread ?? [];
  // What the account answered for each entry, kept for the account it
  // came from (`recordAnswers`), so the list shows it on a later page too.
  const answers: SyncAnswer[] = [];
  const keep = async () => {
    if (known.account && answers.length)
      await recordAnswers(
        known.account,
        answers.splice(0),
        new Date().toISOString(),
      );
  };
  const { cursor, pending } = await pendingEntries();
  // Another sign-in may have the same cursor: an account read from the start.
  if (cursor !== read.cursor || !sameSignIn(known, read)) return 'moved';
  const sending = pending
    // A copy older than the account's unread one would only come back stale.
    .filter(
      ({ kind, row }) =>
        !unread.some(
          (entry) =>
            entry.kind === kind &&
            entry.id === row.id &&
            entry.changedAt > row.changedAt,
        ),
    )
    .map(({ kind, row }) => ({ kind, row, entry: syncEntry(kind, row) }))
    // An entry over the limit stays on this device only.
    .filter(({ kind, row, entry }) => {
      const fits = !entry.body || base64Bytes(entry.body) <= ENTRY_BYTES;
      if (!fits) {
        refused.push(...keptHere(kind, row, 'too-large'));
        // Never sent: the account did not say whether it holds a copy.
        answers.push({
          kind,
          id: row.id,
          changedAt: row.changedAt,
          refusal: { reason: 'too-large' },
        });
      }
      return fits;
    });
  await keep();
  let stale = false;
  for (const batch of batches(sending)) {
    if (!sameSignIn(await signedIn(), known)) return 'moved';
    const { results, space } = await call<SyncReply>(
      SYNC_PATH,
      JSON.stringify({ changes: batch.map(({ entry }) => entry) }),
    );
    const kept = results.flatMap((result) => {
      const sent = batch.find(({ entry }) => entry.id === result.id);
      if (result.status === 'stale') stale = true;
      else if (sent && result.status !== 'accepted') {
        refused.push(...keptHere(sent.kind, sent.row, result.status));
        if ('deleted' in sent.row && result.held === false)
          notThere.push({
            kind: sent.kind,
            id: sent.row.id,
            changedAt: sent.row.changedAt,
          });
      }
      if (sent)
        answers.push({
          kind: sent.kind,
          id: sent.row.id,
          changedAt: sent.row.changedAt,
          ...(result.status === 'accepted' || result.status === 'stale'
            ? {}
            : {
                refusal: {
                  reason: result.status,
                  // The server's answer is untrusted: only a yes or no.
                  ...(typeof result.held === 'boolean'
                    ? { held: result.held }
                    : {}),
                },
              }),
        });
      return sent && result.status === 'accepted' && result.changedAt
        ? [
            {
              kind: sent.kind,
              id: result.id,
              sent: sent.row.changedAt,
              changedAt: result.changedAt,
            },
          ]
        : [];
    });
    await confirmSent(kept, known.account);
    await keep();
    // The account's space once this request's writes were done.
    if (known.account) await keepSpace(known.account, space);
  }
  onlyHere = refused;
  absent = notThere;
  return stale ? 'stale' : 'sent';
}

let running: Promise<void> | null = null;
let again = false;
let lastSync = 0;
/** This page's exchange with the account began at least once. */
let exchanged = false;
/** The wait of a change made here, before the sync it starts. */
let settling: ReturnType<typeof setTimeout> | undefined;
const waitOnline = onlineAttempt();

let syncing = false;
/** Whether this page is at a sync, which `syncing` of `libraryChanges` tells;
 * another tab's is not known here. */
export const isSyncing = () => syncing;

const SYNC_LOCK = 'nautavo-sync';

/** Observe the exchange lock without taking it or starting a sync. */
export async function anotherTabSyncing(): Promise<boolean> {
  if (!navigator.locks || syncing) return false;
  const { held } = await navigator.locks.query();
  return !syncing && !!held?.some(({ name }) => name === SYNC_LOCK);
}

function setSyncing(on: boolean): void {
  syncing = on;
  libraryChanges.dispatchEvent(new Event('syncing'));
}

/**
 * Records how this page's sync ended for `account`, as it was when the sync
 * began, and says so to the account's view: before its exchange was done, for
 * `failure`, or with it. "Synced at" only when the account has everything of
 * this device and this device read everything of it.
 */
async function settle(
  account: SyncAccount,
  failure?: SyncReason,
): Promise<void> {
  const at = new Date().toISOString();
  const { unread } = (await syncAccount().catch(() => undefined)) ?? {};
  let reason = failure;
  if (!failure && !onlyHere.length && !unread?.length)
    reason = await markSynced(at, account.signedInAt, absent).then(
      (kept) => (kept ? undefined : 'changes'),
      () => 'failed',
    );
  outcome = {
    signIn: signInOf(account),
    state: reason ? 'unconfirmed' : 'done',
    ...(reason ? { reason } : {}),
    at,
    onlyHere: failure ? syncOutcome(account).onlyHere : onlyHere,
  };
  libraryChanges.dispatchEvent(new Event('account'));
}

/**
 * One exchange with the account, while a sign-in is current. One the person
 * asked for (`requested`) leaves no attempt for when the connection returns,
 * and takes the place of the sync a change made before it waits for.
 */
async function syncOnce(requested: boolean): Promise<void> {
  const account = await syncAccount().catch(() => undefined);
  if (!account?.active) return;
  // Offline: one attempt when the connection returns, never a retry loop.
  if (requested ? !navigator.onLine : waitOnline(() => void syncNow())) {
    await settle(account, 'failed');
    return;
  }
  /** The sign-in whose account the exchange last read. */
  let served = account;
  const exchange = async (): Promise<undefined> => {
    exchanged = true;
    // What waits is read after this: a change made later has its own sync.
    if (requested) clearTimeout(settling);
    setSyncing(true);
    served = await pull();
    await recheck();
    for (;;) {
      const sent = await push(served);
      if (sent === 'sent') return;
      served = await pull();
      if (sent === 'stale') return;
    }
  };
  // One tab at a time; another one already syncing does it for all.
  const failure = await (
    navigator.locks
      ? navigator.locks.request(SYNC_LOCK, { ifAvailable: true }, (lock) =>
          lock ? exchange() : ('other-tab' as const),
        )
      : exchange()
  ).catch((error: unknown) =>
    error instanceof ServerError && error.status === 429 ? 'limited' : 'failed',
  );
  lastSync = Date.now();
  await settle(account, failure);
  // A sign-in made since, whose account it did not read, has a sync of its
  // own: one made in another tab left it to this page.
  const now = await syncAccount().catch(() => undefined);
  if (now?.active && signInOf(now) !== signInOf(served)) again = true;
}

/** Syncs, and once more for each time it was asked for meanwhile. */
function run(requested: boolean): Promise<void> {
  running = (async () => {
    let asked = requested;
    do {
      again = false;
      await syncOnce(asked);
      asked = false;
    } while (again);
  })().finally(() => {
    running = null;
    setSyncing(false);
  });
  return running;
}

/** Syncs now, or once more after the exchange under way. */
export function syncNow(): Promise<void> {
  if (!running) return run(false);
  again = true;
  return running;
}

/** When Sync now was last pressed, whatever came of it. */
let pressed = 0;
/**
 * The sync a press of Sync now asks for, one exchange at most (and one for a
 * sign-in made during it, whose account it did not read), and its end; null
 * when the press asks for nothing: while this page is at a sync, or as the
 * same press again (a double tap, Enter held down). Offline it ends at once.
 * It leaves nothing to be done later in any case.
 */
export function requestSync(): Promise<void> | null {
  const now = Date.now();
  const repeated = now - pressed < REPEAT_MS;
  pressed = now;
  if (repeated || running) return null;
  return navigator.onLine ? run(true) : Promise.resolve();
}

/**
 * Syncs when the page opens, a moment after each change made here, and when
 * the page shows again after a while; nothing is asked without a current
 * sign-in. Failures wait for the next of these, with no retry.
 */
export function setupSync(): void {
  // One asked for before this is the page's first, if it got to the account.
  void Promise.resolve(running).then(() => {
    if (!exchanged) void syncNow();
  });
  libraryChanges.addEventListener('local', () => {
    clearTimeout(settling);
    settling = setTimeout(() => void syncNow(), SETTLE_MS);
  });
  document.addEventListener('visibilitychange', () => {
    if (
      document.visibilityState === 'visible' &&
      Date.now() - lastSync > STALE_MS
    )
      void syncNow();
  });
}
