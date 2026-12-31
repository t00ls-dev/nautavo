import { newCodeIn, type Limit } from '../../account-words';
import { t } from '../../i18n';
import type { IconName } from '../../icons';
import { Icon } from '../Icon';

/**
 * A button of the account's steps. Held back or at work it is marked, not
 * disabled, so it keeps the focus and a screen reader stays there. While
 * `minute` holds it, it says when another code may be asked for, and a screen
 * reader gets the plain name, which does not change each second.
 */
export function WaitingButton({
  words,
  icon,
  doing,
  held,
  minute = null,
  className = '',
  ...button
}: {
  /** Its own words, in English. */
  words: string;
  /** Before its words, where the ring turns while it works. */
  icon?: IconName;
  /** What its request under way is doing, in English. */
  doing?: string | undefined;
  /** It takes no tap for now. */
  held: boolean;
  minute?: Limit | null;
} & React.ComponentProps<'button'>) {
  const waits = !doing && minute;
  const said = t(doing ?? (waits ? newCodeIn(waits) : words));
  return (
    <button
      {...button}
      className={`${className} account-action ${doing ? 'working' : ''}`}
      aria-disabled={held || undefined}
      aria-label={waits ? t(words) : undefined}
    >
      {icon && !doing && <Icon name={icon} />}
      {icon ? <span className="button-label">{said}</span> : said}
    </button>
  );
}
