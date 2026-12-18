// How the page words what the account's sync left on this device, shared by
// My account (src/account-ui.ts) and Saved routes (src/library-ui.ts).
import { getLanguage } from './i18n';
import type { NotOnAccount, Refusal } from './saved-routes';
import type { SyncKind } from './sync-format';

/** "14:05", with the date before it when it was not today. */
export function when(iso: string): { time: string; date?: string } {
  const at = new Date(iso);
  const locale = getLanguage() === 'pt' ? 'pt-BR' : 'en';
  const time = at.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });
  return at.toDateString() === new Date().toDateString()
    ? { time }
    : {
        time,
        date: at.toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
      };
}

/** Why an entry is only on this device, as source text. */
const NOT_ON_ACCOUNT: Record<NotOnAccount, string> = {
  'too-large': 'Over the size limit for a route',
  quota: 'No room on the account',
  full: 'The server has no room for now',
  limit: 'The account has reached its item limit',
  invalid: 'The account refused it',
};
/** Why the account did not take an entry, as source text; a place over the
 * size limit says so as a place. */
export const notOnAccount = (kind: SyncKind, reason: NotOnAccount): string =>
  kind === 'favorite' && reason === 'too-large'
    ? 'Over the size limit for a place'
    : NOT_ON_ACCOUNT[reason];

/**
 * A saved route's sync warning, as source text: what the account holds of
 * it, only as far as the server said (`held`), then why it was refused. An
 * edit of a route the account has says it cannot sync the changes.
 */
export function refusalWords(
  refusal: Pick<Refusal, 'kind' | 'reason' | 'held'>,
): { copy: string; why: string } {
  const copy =
    refusal.held === true
      ? 'The account has an earlier version.'
      : refusal.held === false
        ? 'This route is only on this device.'
        : 'Could not confirm whether the account has a copy of this route.';
  const why =
    refusal.held === true && refusal.reason === 'quota'
      ? 'No room to sync the changes'
      : notOnAccount(refusal.kind, refusal.reason);
  return { copy, why };
}

/** When a warning kept from an earlier page was answered, as source text:
 * it is the last check, not a new one. */
export function checkedLine(at: string): string {
  const { time, date } = when(at);
  return date
    ? `Last checked on ${date} at ${time}`
    : `Last checked at ${time}`;
}
