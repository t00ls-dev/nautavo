import type { FormEvent } from 'react';
import type { PageArea } from '../../app-nav';
import { opensElsewhere } from '../../app-nav';
import { t } from '../../i18n';
import { address } from '../address';
import { useArea } from '../areas';
import { Icon } from '../Icon';
import { useStore } from '../use-store';
import { Check } from './Check';
import { CodeField } from './CodeField';
import { FieldCard } from './FieldCard';
import {
  accountOf,
  heldBack,
  limitOf,
  type AccountStore,
  type SignInButton,
} from './sign-in';
import { WaitingButton } from './WaitingButton';

/** A page of text read in place, so the address typed and the route stay; a
 * new tab, when asked for, has the page on its own. */
function PageLink({ page, words }: { page: PageArea; words: string }) {
  const { show } = useArea();
  useStore(address, (view) => view.hash);
  return (
    <a
      id={`account-${page}`}
      href={address.of(page)}
      onClick={(event) => {
        if (opensElsewhere(event.nativeEvent)) return;
        event.preventDefault();
        show(page, { from: event.currentTarget });
      }}
    >
      {t(words)}
    </a>
  );
}

/** The sign-in: an email, then the code sent to it. */
export function SignIn({ account }: { account: AccountStore }) {
  const view = useStore(account, (all) => all);
  const { codeEmail, working } = view;
  /** A whole code no longer goes by itself. */
  const byButton = !view.byItself || limitOf(view, 'account-sign-in') !== null;
  const button = (id: SignInButton) => {
    const limit = limitOf(view, id);
    return {
      id,
      doing: working[id],
      held: heldBack(view, id),
      minute: limit?.spacing ? limit : null,
    };
  };
  const submitting = (send: () => void) => (event: FormEvent) => {
    event.preventDefault();
    send();
  };
  return (
    <div
      id="account-out"
      className="account-flow account-sign-in"
      hidden={!view.read || accountOf(view) !== null}
    >
      <h2 id="account-sign-in-title">{t('Sign in')}</h2>
      <form
        id="account-email-step"
        noValidate
        hidden={codeEmail !== null}
        onSubmit={submitting(() => account.ask())}
      >
        <FieldCard id="account-email" label="Email">
          <input
            id="account-email"
            type="email"
            autoComplete="email"
            maxLength={254}
            enterKeyHint="send"
            value={view.email}
            onChange={({ target }) => account.typeEmail(target.value)}
          />
        </FieldCard>
        <Check id="account-out-check" />
        <WaitingButton
          {...button('account-send')}
          className="primary"
          type="submit"
          words="Sign in"
        />
        <p className="hint account-terms">
          <span>{t('By signing in you accept the')}</span>{' '}
          <PageLink page="terms" words="Terms" /> <span>{t('and the')}</span>{' '}
          <PageLink page="privacy" words="Privacy notice" />
          <span>.</span>
        </p>
      </form>
      <form
        id="account-code-step"
        noValidate
        hidden={codeEmail === null}
        onSubmit={submitting(() => account.confirm())}
      >
        <div>
          <p id="account-sent" className="account-edit-label">
            {t('Sent to')}
          </p>
          <button
            id="account-edit-email"
            className="account-edit"
            type="button"
            // The code being checked is of this address.
            aria-disabled={working['account-sign-in'] ? true : undefined}
            onClick={() => account.editEmail()}
          >
            <span className="sr-only">{t('Edit email')}</span>{' '}
            <span
              id="account-code-email"
              className="account-address"
              title={codeEmail ?? ''}
            >
              {codeEmail}
            </span>
            <Icon name="edit" />
          </button>
        </div>
        <CodeField
          id="account-otp"
          label="Enter the code we sent to your email"
          aria-describedby={`account-sent account-code-email${byButton ? ' account-code-hint' : ''}`}
          value={view.code}
          turn={view.turn}
          wrong={view.wrongCode}
          onType={(typed, clear) => account.typeCode(typed, clear)}
        />
        <Check id="account-code-check" />
        <WaitingButton
          {...button('account-sign-in')}
          className="primary"
          type="submit"
          words="Confirm code"
        />
        <WaitingButton
          {...button('account-resend')}
          className="account-secondary"
          type="button"
          words="New code"
          onClick={() => account.askAgain()}
        />
        {/* Last, so nothing moves as it comes, right after an error. */}
        {byButton && (
          <p id="account-code-hint" className="hint account-code-hint">
            {t('Confirm code signs you in.')}
          </p>
        )}
      </form>
      <p id="account-progress" className="sr-only" role="status">
        {t(Object.values(working)[0] ?? '')}
      </p>
    </div>
  );
}
