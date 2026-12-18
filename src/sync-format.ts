// The sync of saved routes and favorites with the optional account
// (docs/ACCOUNTS.md), shared by the device (src/sync.ts) and the Worker
// (src/sync-server.ts): the route, the limits and what goes each way. The
// Worker never reads an entry: it keeps the bytes the device compressed.
import { ACCOUNT_PATH } from './account-format.ts';

/** Where a device sends its changes and asks for the account's. */
export const SYNC_PATH = `${ACCOUNT_PATH}/sync`;
/** The kinds of entry, one per IndexedDB store. */
export const SYNC_KINDS = ['route', 'favorite'] as const;
export type SyncKind = (typeof SYNC_KINDS)[number];
/** The most an entry may take, compressed (the maintainer's decision). */
export const ENTRY_BYTES = 1_500_000;
/** The most an account may hold in all, compressed. */
export const ACCOUNT_BYTES = 2_000_000;
/** The most rows an account may have, deletion marks included. */
export const ACCOUNT_ROWS = 10_000;
/**
 * The compressed bytes one answer or request carries at most, besides one
 * entry larger than that alone: it bounds the Worker's work per request.
 */
export const PAGE_BYTES = 256_000;
/** The most changes one request sends. */
export const PUSH_CHANGES = 50;
/** How far ahead of the server's clock a change's time may be. */
export const CLOCK_SLACK_MS = 5 * 60_000;

/**
 * An entry as it travels: its id, kind and last change, and unless it is a
 * deletion mark, the entry compressed on the device (raw DEFLATE of its JSON,
 * as a backup keeps it) in unpadded base64url.
 */
export interface SyncEntry {
  id: string;
  kind: SyncKind;
  changedAt: string;
  deleted: boolean;
  body?: string;
}
/**
 * The account's space as its quota counts it, when the server answered:
 * the compressed bytes of its routes and favorites that are not deletions
 * (`used`) and the most it may hold (`limit`, `ACCOUNT_BYTES`). Absent
 * from an older Worker's answers.
 */
export interface AccountSpace {
  used: number;
  limit: number;
}
/** What the account has changed since a cursor, one page of it. */
export interface SyncPage {
  /** The account's id, so a device knows when another account signed in. */
  account: string;
  entries: SyncEntry[];
  /** Where the next page starts; the device keeps it once applied. */
  cursor: string;
  more: boolean;
  /** The account's space as it stood when the page was read. */
  space?: AccountSpace;
}
/** What became of a change the device sent. */
type SyncStatus =
  'accepted' | 'stale' | 'too-large' | 'quota' | 'full' | 'limit' | 'invalid';
export interface SyncResult {
  id: string;
  status: SyncStatus;
  /** The time the server kept, when accepted (a clock ahead is cut back). */
  changedAt?: string;
  /** For a change refused (too large, quota, full, limit, invalid): whether
   * the account holds a copy of the entry that is not a deletion, as the
   * account stood once this request's writes were done. Absent when the
   * server cannot say (an unreadable change, or an older Worker). */
  held?: boolean;
}

/** What the account answered to the changes a device sent: each one's
 * result, and its space once this request's writes were done. */
export interface SyncReply {
  results: SyncResult[];
  space?: AccountSpace;
}

/** The space in an answer, or none when it is absent or not two whole
 * numbers of bytes with a limit above zero (the answer is untrusted). */
export function readSpace(value: unknown): AccountSpace | undefined {
  const space = (value ?? {}) as Partial<AccountSpace>;
  return Number.isSafeInteger(space.used) &&
    Number.isSafeInteger(space.limit) &&
    space.used! >= 0 &&
    space.limit! > 0
    ? { used: space.used!, limit: space.limit! }
    : undefined;
}

/** Whether `value` is an entry's id: a UUID, as the device makes them. */
export const isEntryId = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);

/** The bytes an unpadded base64url text holds. */
export const base64Bytes = (text: string): number =>
  Math.floor((text.length * 3) / 4);
