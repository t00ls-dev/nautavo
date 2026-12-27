import { useState, type ReactNode } from 'react';
import type { IconName } from '../icons';
import { IconButton } from './Icon';

interface Action {
  icon: IconName;
  /** English source text. */
  label: string;
  run: () => void;
}
/**
 * An entry kept on this device, as Saved lists it (#213): its name, which does
 * the main thing, then what else can be done to it and, for one the account
 * did not take, a warning whose words show on demand.
 */
export function LibraryRow({
  id,
  mark,
  name,
  detail,
  label,
  open,
  disabled = false,
  warning,
  actions,
}: {
  id: string;
  /** What stands before the name, a decoration. */
  mark: ReactNode;
  name: string;
  detail: string;
  /** What pressing the name does, in the interface's language. */
  label: string;
  open: () => void;
  disabled?: boolean;
  warning?: ReactNode;
  actions: readonly Action[];
}) {
  const [explains, setExplains] = useState(false);
  // One that went away does not come back open.
  if (explains && !warning) setExplains(false);
  return (
    <>
      <div
        className={`library-row ${warning ? 'library-warned' : ''}`}
        data-entry={id}
      >
        {mark}
        <button
          type="button"
          className="library-open"
          title={name}
          disabled={disabled}
          aria-label={label}
          onClick={open}
        >
          <strong>{name}</strong>
          <small>{detail}</small>
        </button>
        {warning ? (
          <IconButton
            className="library-sync"
            icon="alert"
            label={`Sync warning: ${name}`}
            only
            aria-controls={`sync-detail-${id}`}
            aria-expanded={explains}
            onClick={() => setExplains(!explains)}
          />
        ) : null}
        {actions.map((action) => (
          <IconButton
            key={action.icon}
            icon={action.icon}
            label={action.label}
            only
            onClick={action.run}
          />
        ))}
      </div>
      {warning ? (
        <div
          id={`sync-detail-${id}`}
          className="library-sync-detail"
          hidden={!explains}
        >
          {warning}
        </div>
      ) : null}
    </>
  );
}
