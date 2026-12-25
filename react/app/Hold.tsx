import { t } from '../../src/i18n';

/**
 * What an area shows in place of what it still has to load: its place held,
 * nothing, or why it could not load.
 */
export function Hold({
  area,
  loading,
  failure,
}: {
  area: string;
  loading: boolean;
  /** English source text. */
  failure: string;
}) {
  return (
    <>
      <div
        id={`${area}-loading`}
        className="skeleton"
        role="status"
        hidden={!loading}
      >
        <span className="sr-only">{t('Loading…')}</span>
        <span />
        <span />
      </div>
      <p id={`${area}-offline`} className="hint" role="status">
        {t(failure)}
      </p>
    </>
  );
}
