import { useEffect, useState } from 'react';
import { t } from '../../i18n';
import { useStore } from '../use-store';
import { DeleteSheet } from './DeleteSheet';
import { DeletionStore } from './deletion';
import { AccountStore } from './sign-in';
import { SignedIn } from './SignedIn';
import { SignIn } from './SignIn';

/** My account under its title: signed in, the account's rows; signed out,
 * the sign-in. Loaded only by a build with accounts (AccountArea.tsx). */
export function AccountPanel({
  shown,
  onRead,
}: {
  /** The area shows. */
  shown: boolean;
  /** What the device knows of the account was read, and it is drawn. */
  onRead: () => void;
}) {
  const [account] = useState(() => new AccountStore());
  const [deletion] = useState(() => new DeletionStore(account));
  const { read, message } = useStore(account, (view) => view);
  useEffect(() => void account.read(), [account]);
  useEffect(() => {
    if (!shown) return;
    void account.enter();
    return () => account.leave();
  }, [shown, account]);
  useEffect(() => {
    if (read) onRead();
  }, [read, onRead]);
  return (
    <section
      className="settings-section account-section"
      aria-labelledby="account-title"
    >
      <SignedIn
        account={account}
        shown={shown}
        onDelete={() => void deletion.start()}
      />
      <SignIn account={account} />
      <p id="account-status" className="hint" role="status">
        {t(message)}
      </p>
      <DeleteSheet account={account} deletion={deletion} />
    </section>
  );
}
