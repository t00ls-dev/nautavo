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
  otherTab = false,
): { text: string; icon: IconName } {
  if (syncing) return { text: 'Syncing…', icon: 'clock' };
  if (otherTab) return { text: 'Sync active in another tab', icon: 'alert' };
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

/** Why the last sync left something here unconfirmed, as source text. */
const UNCONFIRMED: Record<SyncReason, string> = {
  failed: 'Did not finish. Try again.',
  limited: 'Too many requests. Try later.',
  'other-tab': 'Another tab was syncing',
  changes: 'Some changes not synced',
};
/**
 * What the sync control says besides the time, as source text: that it needs a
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

export const CODE_LENGTH = 6;
/** The code in a field's `value`, typed, pasted or filled in with whatever the
 * email has around it: its one run of six digits, or else its digits in
 * order, with no space, line break, dash or word between them. */
export const codeOf = (value: string) =>
  value.match(/\d+/g)?.find((run) => run.length === CODE_LENGTH) ??
  value.replace(/\D+/g, '').slice(0, CODE_LENGTH);
export const isCode = (code: string) => /^\d{6}$/.test(code);
/** Whether a text pasted or suggested can have no other code than `codeOf`'s:
 * its one run of six digits, with a word between it and any other digit and
 * fewer than another six of these, or six digits in all, by threes or one by
 * one with only spaces and dashes between them. Not two codes, a longer
 * number, in groups or not, nor a date or a time. */
export function isClearCode(text: string): boolean {
  const runs = text.match(/\d+/g) ?? [];
  if (runs.some((run) => run.length === CODE_LENGTH))
    return (
      runs.join('').length < 2 * CODE_LENGTH &&
      !/\d[^\p{L}\d]+\d{6}|\d{6}[^\p{L}\d]+\d/u.test(text)
    );
  return /^\D*(?:\d{3}[\s\p{Cf}\p{Pd}]+\d{3}|\d(?:[\s\p{Cf}\p{Pd}]+\d){5})\D*$/u.test(
    text,
  );
}
