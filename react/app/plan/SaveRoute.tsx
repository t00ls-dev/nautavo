import { useRef, useState, type FormEvent } from 'react';
import { t } from '../../../src/i18n';
import { ROUTE_NAME_TAKEN } from '../../../src/saved-routes';
import { notify } from '../../../src/snackbar';
import { IconButton } from '../Icon';
import { library, planner } from '../sessions';
import { useStore } from '../use-store';

/** Save route and its sheet, which asks for the name. */
export function SaveRoute() {
  const ready = useStore(
    planner,
    ({ route, pending }) => route !== null && !pending,
  );
  const saving = useStore(library, (view) => view.saving);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  /** Takes the notice of the last save away: the next one has its own. */
  const outcome = useRef<() => void>(() => undefined);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  /** The saved route the sheet updates, chosen when it opens. */
  const [replaces, setReplaces] = useState<string | undefined>();

  const open = () => {
    setReplaces(library.onScreen);
    setName(planner.snapshot().name);
    setError('');
    sheet.current!.showModal();
    // No field takes the focus, so a phone's keyboard stays down.
    sheet.current!.focus();
  };
  const refuse = (message: string) => {
    setError(message);
    field.current!.focus();
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const chosen = name.trim();
    if (!chosen) {
      refuse('Name the route to save it.');
      return;
    }
    const taken = library.named(chosen);
    if (replaces && taken && taken.id !== replaces) {
      refuse(ROUTE_NAME_TAKEN);
      return;
    }
    sheet.current!.close();
    planner.rename(chosen);
    void library.save(replaces).then((saved) => {
      outcome.current();
      outcome.current = () => undefined;
      if (saved)
        outcome.current = notify({
          kind: 'success',
          message: 'Route saved on this device.',
          from: button.current ?? undefined,
        });
    });
  };
  return (
    <>
      <IconButton
        ref={button}
        id="save-route"
        className="primary"
        icon="bookmark"
        label="Save route"
        aria-haspopup="dialog"
        aria-controls="save-dialog"
        disabled={!ready || saving}
        onClick={open}
      />
      <dialog
        ref={sheet}
        id="save-dialog"
        className="nav-notice save-dialog"
        aria-labelledby="save-title"
        tabIndex={-1}
      >
        <form id="save-form" method="dialog" noValidate onSubmit={submit}>
          <h2 id="save-title">{t('Save route')}</h2>
          <label htmlFor="save-name">{t('Route name')}</label>
          <input
            ref={field}
            id="save-name"
            type="text"
            maxLength={160}
            autoComplete="off"
            enterKeyHint="done"
            placeholder={t('My road trip')}
            value={name}
            aria-invalid={error ? true : undefined}
            onChange={({ target }) => {
              setName(target.value);
              setError('');
            }}
          />
          <p
            id="save-error"
            className="dialog-error"
            role="alert"
            hidden={!error}
          >
            {t(error)}
          </p>
          <button id="save-confirm" className="primary" type="submit">
            {t(
              replaces || library.named(name.trim())
                ? 'Update saved route'
                : 'Save',
            )}
          </button>
          <button
            id="save-cancel"
            type="button"
            onClick={() => sheet.current!.close()}
          >
            {t('Cancel')}
          </button>
        </form>
      </dialog>
    </>
  );
}
