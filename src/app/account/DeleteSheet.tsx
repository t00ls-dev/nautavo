import { useEffect, useRef, type ReactNode } from 'react';
import { STEPS } from '../../account-words';
import { keepAboveKeyboard, keepStill } from '../../account-fields';
import { ignoreHeldEnter } from '../../dom';
import { t } from '../../i18n';
import type { IconName } from '../../icons';
import { useArea } from '../areas';
import { Icon } from '../Icon';
import { useStore } from '../use-store';
import { Check } from './Check';
import { CodeField } from './CodeField';
import {
  minuteOf,
  wordTyped,
  type DeletionButton,
  type DeletionStep,
  type DeletionStore,
} from './deletion';
import type { AccountStore } from './sign-in';
import { WaitingButton } from './WaitingButton';

const Mark = ({
  name,
  className = '',
}: {
  name: IconName;
  className?: string;
}) => (
  <span className={`delete-mark ${className}`}>
    <Icon name={name} />
  </span>
);
/** A card's line: an icon in a circle, then its name and its text. */
function CardLine({
  icon,
  name,
  id,
  children,
}: {
  icon: IconName;
  name: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <div className="delete-line">
      <Mark name={icon} />
      <p>
        <strong>{t(name)}</strong>
        <span id={id}>{children}</span>
      </p>
    </div>
  );
}
/** `text` with the address in it (and its full stop) on a line of its own
 * where it does not fit beside the rest; one too long for that breaks after
 * its @ first. */
function WithAddress({ text }: { text: string }) {
  const address = /\S+@\S+/.exec(text);
  if (!address) return text;
  const at = address[0].indexOf('@') + 1;
  return (
    <>
      {text.slice(0, address.index)}
      <span className="delete-whole">
        {address[0].slice(0, at)}
        <wbr />
        {address[0].slice(at)}
      </span>
      {text.slice(address.index + address[0].length)}
    </>
  );
}

/**
 * What a step holds over its buttons, the part that scrolls where the sheet
 * has no room for all of it: how far the step is, its title, which takes the
 * focus as it shows and reads as the sheet's name, and its content.
 */
function Body({
  step,
  title,
  shown,
  children,
}: {
  step: DeletionStep;
  /** English source text. */
  title: string;
  shown: boolean;
  children: ReactNode;
}) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (shown) body.current!.scrollTop = 0;
  }, [shown]);
  const heading = (
    <h2
      id={`account-delete-${step === 'done' ? 'done-title' : `title-${step}`}`}
      tabIndex={-1}
      aria-describedby={
        step === 'done' ? undefined : `account-delete-count-${step}`
      }
    >
      {t(title)}
    </h2>
  );
  return (
    <div ref={body} className="delete-body">
      <div>
        {step === 'done' ? (
          <Mark name="tick" className="delete-done-mark" />
        ) : (
          <div className="delete-steps">
            <span className="delete-bars" aria-hidden="true">
              {Array.from({ length: STEPS }, (_, i) => (
                <span key={i} className={i < step ? 'done' : undefined} />
              ))}
            </span>
            <span id={`account-delete-count-${step}`}>
              {t(`${step} of ${STEPS}`)}
            </span>
          </div>
        )}
        {heading}
        {children}
      </div>
    </div>
  );
}
/** A step's line for what went wrong, said at once by a screen reader. */
function StepError({
  step,
  message,
}: {
  step: number;
  message?: string | undefined;
}) {
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) line.current!.scrollIntoView({ block: 'nearest' });
  }, [message]);
  return (
    <p
      ref={line}
      id={`account-delete-error-${step}`}
      className="dialog-error"
      role="alert"
      hidden={!message}
    >
      {t(message ?? '')}
    </p>
  );
}

/** The deletion of the account, in the steps of `DeletionStore`. */
export function DeleteSheet({
  account,
  deletion,
}: {
  account: AccountStore;
  deletion: DeletionStore;
}) {
  const { show } = useArea();
  const view = useStore(deletion, (all) => all);
  const exporting = useStore(account, (all) => all.exporting);
  const { step, errors, working, deleting, address } = view;
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    keepAboveKeyboard(sheet.current!);
    keepStill(sheet.current!);
  }, []);
  const button = (id: DeletionButton) => {
    const minute = minuteOf(view, id);
    return {
      id,
      doing: working?.button === id ? working.doing : undefined,
      held: working !== null || minute !== null,
      minute,
    };
  };
  const cancel = (
    <button
      className="account-action account-delete-cancel"
      type="button"
      disabled={deleting}
      onClick={() => deletion.close()}
    >
      {t('Cancel')}
    </button>
  );
  return (
    <dialog
      ref={sheet}
      id="account-delete-dialog"
      className="nav-notice account-delete-sheet"
      aria-labelledby={`account-delete-${step === 'done' ? 'done-title' : `title-${step}`}`}
      tabIndex={-1}
      // While the deletion is under way, Escape does not close the sheet.
      onCancel={(event) => deleting && event.preventDefault()}
      onClose={() => deletion.closed()}
    >
      <section id="account-delete-1" hidden={step !== 1}>
        <Body step={1} title="Delete account?" shown={step === 1}>
          <p className="delete-lead">
            {t(
              'Deletion is permanent. Before you continue, check what changes.',
            )}
          </p>
          <div className="delete-card">
            <CardLine icon="cloud" name="On the account">
              {t(
                'The account and its synced routes and favorites will be deleted.',
              )}
            </CardLine>
            <CardLine icon="phone" name="On this device">
              {t('The copies already saved in this browser stay.')}
            </CardLine>
          </div>
          <button
            id="account-delete-download"
            className="delete-download"
            type="button"
            aria-disabled={exporting || undefined}
            onKeyDown={ignoreHeldEnter}
            onClick={() =>
              account.download('account-delete-download', (message) =>
                deletion.say(1, message),
              )
            }
          >
            <Mark name="download" />
            <span>
              <span className="button-label">
                {t(exporting ? 'Exporting…' : 'Download my account data')}
              </span>
              <span className="delete-download-why">
                {t('Keep a copy before deleting')}
              </span>
            </span>
          </button>
          <StepError step={1} message={errors[1]} />
        </Body>
        <div className="delete-actions">
          {cancel}
          <button
            id="account-delete-next"
            className="primary account-action"
            type="button"
            onClick={() => deletion.go(2)}
          >
            {t('Next')}
          </button>
        </div>
      </section>
      <section id="account-delete-2" hidden={step !== 2}>
        <Body step={2} title="Send code" shown={step === 2}>
          <p className="delete-lead">
            {t(
              "Ask for a one-time code to confirm that you have access to the account's email.",
            )}
          </p>
          <div className="delete-card delete-address">
            <CardLine
              icon="mail"
              name="Account email"
              id="account-delete-email"
            >
              <WithAddress text={address} />
            </CardLine>
          </div>
          <Check id="account-delete-check" />
          <StepError step={2} message={errors[2]} />
        </Body>
        <div className="delete-actions">
          {cancel}
          <WaitingButton
            {...button('account-delete-send')}
            className="primary"
            type="button"
            words="Send code"
            onClick={() => deletion.ask(2)}
          />
        </div>
      </section>
      <form
        id="account-delete-3"
        noValidate
        hidden={step !== 3}
        onSubmit={(event) => {
          event.preventDefault();
          deletion.confirmCode();
        }}
      >
        <Body step={3} title="Confirm code" shown={step === 3}>
          <p id="account-delete-sent" className="delete-lead">
            <WithAddress
              text={t(
                `We sent a code to ${address}. It is valid for 10 minutes.`,
              )}
            />
          </p>
          <CodeField
            id="account-delete-otp"
            label="6-digit code"
            aria-describedby="account-delete-sent account-delete-error-3"
            readOnly={working?.button === 'account-delete-check-code'}
            value={view.code}
            turn={view.turn}
            wrong={view.wrongCode}
            onType={(typed) => deletion.typeCode(typed)}
          />
          <StepError step={3} message={errors[3]} />
          <Check id="account-delete-resend-check" />
          <WaitingButton
            {...button('account-delete-resend')}
            className="account-secondary"
            type="button"
            words="Send a new code"
            onClick={() => deletion.ask(3)}
          />
        </Body>
        <div className="delete-actions">
          {cancel}
          <WaitingButton
            {...button('account-delete-check-code')}
            className="primary"
            type="submit"
            words="Confirm code"
          />
        </div>
      </form>
      <section id="account-delete-4" hidden={step !== 4}>
        <Body step={4} title="Delete account" shown={step === 4}>
          <p className="delete-lead">
            {t(
              'Deletion is permanent. It erases the account and its synced routes and favorites.',
            )}
          </p>
          <div className="delete-field">
            <label htmlFor="account-delete-word">
              {t('Type DELETE to confirm')}
            </label>
            <input
              id="account-delete-word"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              aria-describedby="account-delete-error-4"
              readOnly={deleting}
              disabled={view.unknown}
              value={view.word}
              onChange={({ target }) => deletion.typeWord(target.value)}
              onKeyDown={(event) => {
                // Enter or Done only ends the typing: the deletion starts
                // from its button.
                if (event.key !== 'Enter') return;
                event.preventDefault();
                event.currentTarget.blur();
              }}
            />
          </div>
          <StepError step={4} message={errors[4]} />
        </Body>
        <div className="delete-actions" hidden={view.unknown}>
          {cancel}
          <WaitingButton
            {...button('account-delete-confirm')}
            className="danger"
            type="button"
            words="Delete account"
            disabled={!wordTyped(view)}
            onClick={() => deletion.delete()}
          />
        </div>
        <div className="delete-actions" hidden={!view.unknown}>
          <button
            id="account-delete-close"
            className="account-action"
            type="button"
            onClick={() => deletion.close()}
          >
            {t('Close')}
          </button>
        </div>
      </section>
      <section id="account-delete-done" hidden={step !== 'done'}>
        <Body step="done" title="Account deleted" shown={step === 'done'}>
          <p className="delete-lead">
            {t(
              'Your session has ended. The routes and favorites already in this browser are still in Saved.',
            )}
          </p>
        </Body>
        <div className="delete-actions">
          <button
            id="account-delete-saved"
            className="primary account-action"
            type="button"
            onClick={() => {
              deletion.close();
              show('saved');
            }}
          >
            {t('Go to Saved')}
          </button>
        </div>
      </section>
      <p id="account-delete-progress" className="sr-only" role="status">
        {t(working?.doing ?? '')}
      </p>
    </dialog>
  );
}
