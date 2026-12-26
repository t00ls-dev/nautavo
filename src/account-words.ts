// What My account says and counts, apart from how it is drawn
// (docs/ACCOUNTS.md): its sync, its codes and how long a limit lasts.
import { AccountError, FAILED } from './account-client';
import type { IconName } from './icons';
import type { SyncAccount } from './saved-routes';
import type { OnlyHere, SyncOutcome, SyncReason } from './sync';
import type { SyncKind } from './sync-format';
import { when } from './sync-words';

/** The steps of the deletion, each in a block of its own in the sheet. */
export const STEPS = 4;

/** A limit reached: until when, as its answer said, and for a code asked
 * for, the address it was for. */
export interface Limit {
  until: number;
  email?: string;
  /** The minute after a code sent: New code alone waits for it, saying how
   * long is left. */
  spacing?: true;
}

/** When another code may be asked for, in whole seconds. */
export const newCodeIn = ({ until }: Limit) =>
  `New code in ${Math.max(1, Math.ceil((until - Date.now()) / 1000))}s`;
/** How long those seconds stay true, in ms: until the next one ends. */
export const nextSecond = ({ until }: Limit) =>
  (until - Date.now()) % 1000 || 1000;

/** The message of a refusal, or the general one. */
export const reason = (error: unknown) =>
  error instanceof AccountError ? error.message : FAILED;

/**
 * The account's sync line, as source text, and its icon: "Syncing…" while
 * this page runs one (`syncing`), then what is confirmed, "Synced at" only
 * for a sync of this page that the account took whole; a time from before,
 * or of another tab, is only the last sync, never a confirmation.
 */
export function syncedLine(
  account: SyncAccount,
  outcome: SyncOutcome,
  syncing: boolean,
): { text: string; icon: IconName } {
  if (syncing) return { text: 'Syncing…', icon: 'clock' };
  if (
    outcome.state === 'done' &&
    (outcome.onlyHere.length || account.unread?.length)
  )
    return { text: 'Not everything synced', icon: 'alert' };
  if (
    outcome.state === 'done' &&
    account.lastSync &&
    account.lastSync === outcome.at
  ) {
    const { time, date } = when(account.lastSync);
    return {
      text: date ? `Synced on ${date} at ${time}` : `Synced at ${time}`,
      icon: 'check',
    };
  }
  if (!account.lastSync) return { text: 'Not synced yet', icon: 'clock' };
  const { time, date } = when(account.lastSync);
  return {
    text: date ? `Last synced on ${date} at ${time}` : `Last synced at ${time}`,
    icon: 'clock',
  };
}

/** Why the last sync left something here unconfirmed, as source text, short
 * enough for one line of Sync now on the narrowest phone. */
const UNCONFIRMED: Record<SyncReason, string> = {
  failed: 'Did not finish. Try again.',
  limited: 'Too many requests. Try later.',
  'other-tab': 'Another tab was syncing',
  changes: 'Some changes not synced',
};
/**
 * What Sync now says besides its name, as source text: that it needs a
 * connection, or how the last sync, asked for or not, left something here
 * unconfirmed; null when there is nothing to say. A complete sync kept since
 * then, as another tab's, takes the reason away.
 */
export function syncNote(
  account: SyncAccount,
  { reason, at = '' }: SyncOutcome,
  offline: boolean,
): string | null {
  if (offline) return 'Needs a connection';
  if (!reason || (account.lastSync ?? '') > at) return null;
  return UNCONFIRMED[reason];
}

/** "1 route …" or "N routes …" before `what`, named after what `entries`
 * hold: routes, places, or both as items. */
export function counted(entries: readonly { kind: SyncKind }[], what: string) {
  const n = entries.length;
  const kinds = new Set(entries.map((entry) => entry.kind));
  const noun = kinds.size > 1 ? 'item' : kinds.has('route') ? 'route' : 'place';
  return `${n} ${noun}${n === 1 ? '' : 's'} ${what}`;
}

/** The notice's count and its control, named after what it lists. */
export function onlyHereWords(entries: readonly OnlyHere[]): {
  count: string;
  see: string;
} {
  const kinds = new Set(entries.map((entry) => entry.kind));
  return {
    count: counted(entries, 'only on this device'),
    see:
      kinds.size > 1
        ? 'See items'
        : kinds.has('route')
          ? 'See routes'
          : 'See places',
  };
}

const CODE = /^\d{6}$/;
/** What a code pasted from an email may hold between its digits: spaces,
 * no-break and thin ones included, and the zero-width characters. */
const SPACES = /[\s\u200b-\u200d\u2060]+/g;
/** The code in a field's `value`, pasted or filled in as the email shows it:
 * its spaces go before its six digits are counted. */
export const codeOf = (value: string) => value.replace(SPACES, '').slice(0, 6);
export const isCode = (code: string) => CODE.test(code);
