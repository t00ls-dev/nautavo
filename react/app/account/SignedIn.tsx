import { useState } from 'react';
import { counted, onlyHereWords, syncedLine } from '../../../src/account-words';
import { t } from '../../../src/i18n';
import type { IconName } from '../../../src/icons';
import { syncOutcome, type OnlyHere } from '../../../src/sync';
import type { AccountSpace } from '../../../src/sync-format';
import { notOnAccount, spaceWords } from '../../../src/sync-words';
import { Icon } from '../Icon';
import { useStore } from '../use-store';
import { accountOf, type AccountStore } from './sign-in';

/** A row that is a button: its icon, then its words. */
function RowButton({
  icon,
  className = '',
  children,
  ...button
}: { icon: IconName } & React.ComponentProps<'button'>) {
  return (
    <button {...button} type="button" className={`settings-row ${className}`}>
      <Icon name={icon} />
      <span className="button-label">{children}</span>
    </button>
  );
}

/**
 * The account's space as the server last answered it, kept while a sync runs
 * or the page is offline: a meter of its bytes, read once as its words; none
 * known yet, a dash with no bar and no meter.
 */
function Space({ space }: { space: AccountSpace | undefined }) {
  const words = space && spaceWords(space);
  return (
    <div className="settings-row account-space">
      <Icon name="storage" />
      <div
        id="account-space"
        className="account-row-text"
        {...(space && {
          role: 'meter',
          'aria-labelledby': 'account-space-label',
          'aria-valuemin': 0,
          'aria-valuemax': space.limit,
          'aria-valuenow': Math.min(space.used, space.limit),
          'aria-valuetext': t(words!.spoken),
        })}
      >
        <span id="account-space-label" className="account-sub">
          {t('Account space')}
        </span>
        <span
          id="account-space-value"
          className="account-space-value"
          aria-hidden="true"
        >
          {words ? t(words.text) : '–'}
        </span>
        <span
          id="account-space-bar"
          className={[
            'account-space-bar',
            words && words.level !== 'normal'
              ? `account-space-${words.level}`
              : '',
            words?.full ? 'account-space-full' : '',
          ].join(' ')}
          aria-hidden="true"
          hidden={!space}
        >
          <span style={{ width: `${(words?.share ?? 0) * 100}%` }} />
        </span>
        <span id="account-space-unknown" className="sr-only" hidden={!!space}>
          {t('Not known yet')}
        </span>
      </div>
    </div>
  );
}

/** Entries the account did not take: how many, and on demand which and why,
 * apart from the account's card. */
function OnlyOnThisDevice({ entries }: { entries: readonly OnlyHere[] }) {
  const [open, setOpen] = useState(false);
  if (!entries.length && open) setOpen(false);
  const words = onlyHereWords(entries);
  const byName = [...entries].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <details
      id="account-only-here"
      className="account-only-here"
      hidden={!entries.length}
      open={open}
      onToggle={({ currentTarget }) => setOpen(currentTarget.open)}
    >
      <summary>
        <Icon name="alert" />
        <span id="account-only-count" className="account-only-count">
          {t(words.count)}
        </span>
        <span id="account-only-toggle" className="account-only-toggle">
          {t(open ? 'Hide' : words.see)}
        </span>
      </summary>
      <ul id="account-only-list" className="account-only-list">
        {byName.map((entry) => (
          <li key={`${entry.kind} ${entry.id}`}>
            {/* Cut after two lines on screen only: the whole name stays its
                text and its title. */}
            <span className="account-only-name" title={entry.name}>
              {entry.name}
            </span>
            <span className="account-only-why">
              {t(notOnAccount(entry.kind, entry.reason))}
            </span>
          </li>
        ))}
      </ul>
      <p className="account-only-backup">
        {t('To keep a copy, go to Settings and tap Save backup.')}
      </p>
    </details>
  );
}

/** The account signed in to: its address, its last sync and its space, then
 * its data and its deletion. */
export function SignedIn({
  account,
  onDelete,
}: {
  account: AccountStore;
  onDelete: () => void;
}) {
  const known = useStore(account, accountOf);
  const exporting = useStore(account, (view) => view.exporting);
  const address = known?.email ?? '';
  const outcome = syncOutcome(known ?? undefined);
  const synced = known && syncedLine(known, outcome);
  const unread = known?.unread ?? [];
  return (
    <div id="account-in" hidden={!known}>
      <div className="settings-card">
        <div className="settings-row account-who">
          <Icon name="person" />
          <span className="account-row-text">
            <span
              id="account-in-email"
              className="account-address"
              title={address}
            >
              {address}
            </span>
            <span
              className={[
                'account-sub account-synced',
                synced?.icon === 'alert' ? 'account-not-synced' : '',
                synced?.icon === 'check' ? 'account-synced-ok' : '',
              ].join(' ')}
            >
              <Icon name={synced?.icon ?? 'clock'} />
              <span id="account-synced">{t(synced?.text ?? '')}</span>
            </span>
          </span>
        </div>
        <Space space={known?.space} />
        <RowButton
          id="account-sign-out"
          icon="logout"
          onClick={() => account.signOut()}
        >
          <span className="account-row-text">
            <span>{t('Sign out')}</span>
            <span className="account-sub">
              {t('Routes stay on this device')}
            </span>
          </span>
        </RowButton>
      </div>
      <OnlyOnThisDevice entries={outcome.onlyHere} />
      {/* Entries of the account this version could not read, until each reads
          or the account takes a newer one from here. */}
      <div
        id="account-unread"
        className="account-unread"
        hidden={!unread.length}
      >
        <Icon name="alert" />
        <span className="account-unread-text">
          <span id="account-unread-count">
            {t(counted(unread, 'on the account could not be read'))}
          </span>
          <span className="account-unread-why">
            {t("We'll try again when you reopen the app.")}
          </span>
        </span>
      </div>
      <h3 id="account-privacy-title" className="settings-subtitle">
        {t('Privacy')}
      </h3>
      <div
        className="settings-card"
        role="group"
        aria-labelledby="account-privacy-title"
      >
        <RowButton
          id="account-export"
          icon="download"
          disabled={exporting}
          onClick={() => account.download()}
        >
          {t(exporting ? 'Exporting…' : 'Download my account data')}
        </RowButton>
        <RowButton
          id="account-delete"
          icon="trash"
          className="account-danger"
          onClick={onDelete}
        >
          {t('Delete account')}
        </RowButton>
      </div>
    </div>
  );
}
