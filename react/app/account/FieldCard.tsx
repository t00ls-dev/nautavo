import type { ReactNode } from 'react';
import { t } from '../../../src/i18n';

/** A field in a card: its label above, the field below. */
export function FieldCard({
  id,
  label,
  children,
}: {
  id: string;
  /** English source text. */
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="settings-card">
      <div className="settings-field">
        <label htmlFor={id}>{t(label)}</label>
        {children}
      </div>
    </div>
  );
}
