import { useLayoutEffect } from 'react';
import { activitySummary } from '../../../src/activity-summary';
import { t } from '../../../src/i18n';
import { Icon } from '../Icon';
import { importAsRoute } from '../import-route';
import { locale } from '../locale';
import { shareImage } from '../on-demand';
import { activity, device, planner } from '../sessions';
import { useStore } from '../use-store';

/** What is said of the activity open, in the units in use, or null. */
export function useActivity() {
  const open = useStore(activity, (view) => view.open);
  useStore(device, (view) => view.written);
  return open && activitySummary(open, locale());
}

/** Leaves the activity, with the route as it was before it. */
function close(): void {
  activity.close();
  planner.say('Activity closed. The planned route is as you left it.');
}

/**
 * A recording open for viewing (#156), apart from the route, in its place in
 * the panel. Its charts are drawn by src/activity-charts.ts.
 */
export function ActivityPanel() {
  const shown = useActivity();
  const open = shown !== null;
  useLayoutEffect(() => {
    document.body.classList.toggle('activity-open', open);
  }, [open]);
  return (
    <section
      id="activity"
      className="activity"
      aria-labelledby="activity-title"
      hidden={!open}
    >
      <h2 id="activity-title">{t(shown?.name ?? '')}</h2>
      <p id="activity-when" className="hint">
        {shown?.when}
      </p>
      <dl id="activity-stats" className="stats">
        {shown?.stats.map(({ label, value, note }) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>
              <strong>{value}</strong>
              {note ? <span>{note}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
      <ul id="activity-values" className="activity-values">
        {shown?.values.map(([icon, label, value]) => (
          <li key={label}>
            <Icon name={icon} />
            <span>{t(label)}</span>
            <b>{value}</b>
          </li>
        ))}
      </ul>
      <details id="activity-charts-row" className="activity-charts-row">
        <summary>{t('Charts')}</summary>
        <div id="activity-charts" />
      </details>
      <p className="hint">
        {t(
          'Times and sensor values are read on this device only and are not saved.',
        )}
      </p>
      <div className="activity-actions">
        <button
          id="activity-share"
          type="button"
          onClick={() => shareImage('activity')}
        >
          {t('Share image')}
        </button>
        <button id="activity-route" type="button" onClick={importAsRoute}>
          {t('Use as route')}
        </button>
        <button id="activity-close" type="button" onClick={close}>
          {t('Close activity')}
        </button>
      </div>
    </section>
  );
}
