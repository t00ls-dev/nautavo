import { iconParts, type IconName } from '../../src/icons';
import { t } from '../../src/i18n';

/** The app's own icons (src/icons.ts), as React draws them: what all of them
 * share of their look is in app.css, and not in each. */
export function Icon({
  name,
  className = '',
  style,
}: {
  name: IconName;
  className?: string;
  style?: React.CSSProperties | undefined;
}) {
  const { html, className: own } = iconParts(name);
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className ? `${own} ${className}` : own}
      style={style}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** A button with an icon and its words, as `iconControl` makes them. */
export function IconButton({
  icon: name,
  label,
  only = false,
  className = '',
  children,
  ...button
}: {
  icon: IconName;
  /** English source text. */
  label: string;
  /** The icon alone shows at every width. */
  only?: boolean;
} & React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label={t(label)}
      title={t(label)}
      {...button}
      className={`icon-control ${only ? 'icon-only' : ''} ${className}`}
    >
      <Icon name={name} />
      <span className="button-label">{children ?? t(label)}</span>
    </button>
  );
}
