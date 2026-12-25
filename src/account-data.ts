// The download of the account's data in My account (docs/ACCOUNTS.md).
import { AccountError, exportAccount } from './account-client';
import { reason } from './account-words';
import { track } from './analytics';
import { setSyncActive } from './saved-routes';
import { exportFile, JSON_TYPES, sharesFirst } from './share-file';

/** Hands the account's data to the person as a file. What is to be said of
 * it, or why it could not be made (an ended session also stops syncing). */
export async function downloadAccountData(
  /** Runs once the data came, or did not. */
  answered: () => void,
): Promise<string> {
  let data;
  try {
    data = await exportAccount();
  } catch (error) {
    answered();
    if (error instanceof AccountError && error.status === 401)
      await setSyncActive(false);
    return reason(error);
  }
  answered();
  const { text, unreadable } = data;
  track('account_used', { action: 'exported' });
  const result = await exportFile(
    text,
    `nautavo-account-${new Date().toISOString().slice(0, 10)}.json`,
    {
      share: sharesFirst(),
      types: JSON_TYPES,
      downloadType: 'application/json',
    },
  );
  // Entries this version could not read are in the file as stored.
  if (result === 'cancelled' || !unreadable) return '';
  return unreadable === 1
    ? '1 item could not be read here and is in the file as stored.'
    : `${unreadable} items could not be read here and are in the file as stored.`;
}
