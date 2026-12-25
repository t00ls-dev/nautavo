import { useEffect, useRef, useState, type ReactNode } from 'react';
import { localDateTime } from '../../../src/departure-time';
import { trackPreference } from '../../../src/analytics';
import { attentionWords } from '../../../src/attention-ui';
import { keepInPlace } from '../../../src/field-place';
import { t } from '../../../src/i18n';
import type { IconName } from '../../../src/icons';
import { tripLine } from '../../../src/summary-ui';
import {
  snapSpeed,
  speedFromKmh,
  speedInputBounds,
  speedNotches,
  speedToKmh,
} from '../../../src/travel-time';
import { distanceLabel, withUnit } from '../../../src/units';
import { Icon } from '../Icon';
import { locale } from '../locale';
import { analyses, device, planner } from '../sessions';
import { useNativeChange } from '../use-native-change';
import { useStore } from '../use-store';

/** The departure, chosen or automatic: weather, light and arrival follow it. */
function Departure() {
  const field = useRef<HTMLInputElement>(null);
  const departure = useStore(planner, (view) => view.departure);
  const automatic = useStore(planner, (view) => view.automaticDeparture);
  const wrong = useStore(planner, (view) => view.departureError);
  // What is being typed stays: the field is written only while out of use.
  useEffect(() => {
    if (document.activeElement !== field.current && !wrong)
      field.current!.value = departure ? localDateTime(departure) : '';
  }, [departure, wrong]);
  useNativeChange(field, (input) => {
    trackPreference('departure');
    keepInPlace(input, () => planner.depart(input.value));
  });
  return (
    <>
      <div className="departure-field">
        <label htmlFor="departure">{t('Departure')}</label>
        <input
          ref={field}
          id="departure"
          type="datetime-local"
          aria-describedby="departure-error"
          aria-invalid={wrong ? true : undefined}
        />
      </div>
      <p id="departure-error" className="hint error" role="status">
        {t(wrong)}
      </p>
      <label className="check switch-row departure-automatic">
        <input
          id="auto-departure"
          type="checkbox"
          role="switch"
          checked={automatic}
          onChange={({ target }) => {
            trackPreference('departure');
            keepInPlace(target, () =>
              planner.departAutomatically(target.checked),
            );
          }}
        />
        <span>{t('Automatic departure')}</span>
      </label>
    </>
  );
}

/** The average speed, by its notches: fine when low, coarser above. */
function Speed() {
  const field = useRef<HTMLInputElement>(null);
  const units = useStore(device, (view) => view.distance);
  const speedKmh = useStore(device, (view) => view.speedKmh);
  const notches = speedNotches(units);
  const value = snapSpeed(speedFromKmh(speedKmh, units), units);
  const { max } = speedInputBounds(units);
  const unit = units === 'imperial' ? 'mph' : 'km/h';
  // Counted once it is let go, not at every notch it passes.
  useNativeChange(field, () => trackPreference('speed'));
  return (
    <div className="speed-options">
      <label htmlFor="average-speed">{t('Average speed')}</label>
      <div className="speed-field">
        <input
          ref={field}
          id="average-speed"
          className="range-input"
          type="range"
          min={0}
          max={notches.length - 1}
          step={1}
          value={notches.indexOf(value)}
          aria-label={t('Average speed')}
          aria-describedby="speed-range"
          aria-valuemin={1}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={withUnit(value, unit)}
          onChange={({ target }) =>
            device.travelAt(speedToKmh(notches[Number(target.value)], units))
          }
        />
        <output id="average-speed-value" htmlFor="average-speed">
          {value}
        </output>
        <span id="speed-unit">{unit}</span>
      </div>
      <p id="speed-range" className="hint">
        {withUnit(`1–${max}`, unit)}
      </p>
    </div>
  );
}

/** The roads the calculation prefers: part of the route, as its points are. */
function Roads() {
  const main = useStore(planner, (view) => view.prefersMainRoads);
  const unpaved = useStore(planner, (view) => view.avoidsUnpaved);
  const locked = useStore(planner, (view) => view.locked);
  return (
    <div
      className="route-options"
      role="group"
      aria-labelledby="route-options-heading"
    >
      <p id="route-options-heading" className="route-options-heading">
        {t('Roads')}
      </p>
      <label className="check switch-row">
        <input
          id="prefer"
          type="checkbox"
          role="switch"
          checked={main}
          onChange={({ target }) => {
            if (!locked) trackPreference('prefer_main_roads');
            planner.preferMainRoads(target.checked);
          }}
        />
        <Icon name="surface" />
        <span>{t('Prefer main roads')}</span>
      </label>
      <label className="check switch-row">
        <input
          id="avoid-unpaved"
          type="checkbox"
          role="switch"
          checked={unpaved}
          onChange={({ target }) => {
            if (!locked) trackPreference('avoid_unpaved');
            planner.avoidUnpaved(target.checked);
          }}
        />
        <Icon name="unpaved" />
        <span>{t('Avoid unpaved roads')}</span>
      </label>
    </div>
  );
}

/** The closed options in two lines: when and how fast, then the roads. From the
 * first route on: an edit, which leaves none for a while, moves nothing. */
function TripLine() {
  const routed = useStore(planner, (view) => view.route !== null);
  const [shown, setShown] = useState(routed);
  if (routed && !shown) setShown(true);
  const departure = useStore(planner, (view) => view.departure);
  const speedKmh = useStore(device, (view) => view.speedKmh);
  // Written from the state itself, which these are parts of.
  useStore(planner, (view) => view.prefersMainRoads);
  useStore(planner, (view) => view.avoidsUnpaved);
  const lines = shown
    ? tripLine(
        Date.parse(departure ?? ''),
        speedKmh,
        planner.current.state,
        locale(),
      )
    : [];
  return (
    <span id="trip-line" className="trip-line">
      {lines.map((parts, line) => (
        <span key={line}>
          {parts.flatMap((part, i) => [
            i ? ' · ' : '',
            <span key={part}>{t(part)}</span>,
          ])}
        </span>
      ))}
    </span>
  );
}

/** A notice on the route: a press shows where, or does what it offers. */
function RouteAlert({
  id,
  icon,
  shown,
  calm = false,
  press,
  children,
}: {
  id: string;
  icon: IconName;
  shown: boolean;
  /** Nothing to look at: not in amber. */
  calm?: boolean;
  press: () => void;
  children: ReactNode;
}) {
  return (
    <button
      id={id}
      className={`route-alert ${calm ? 'route-alert-calm' : ''}`}
      type="button"
      hidden={!shown}
      onClick={press}
    >
      <Icon name={icon} />
      {children}
      <Icon name="chevron" />
    </button>
  );
}
/**
 * What is known of the steep grades, the unpaved roads and the dark on the
 * route; its press asks for what is not known yet.
 */
function AttentionAlert() {
  const attention = useStore(analyses, (view) => view.attention);
  const words = attention && attentionWords(attention, locale());
  return (
    <RouteAlert
      id="attention-alert"
      icon="alert"
      shown={words !== null}
      calm={words?.calm ?? false}
      press={() => analyses.ask((all) => all.showColoring('attention'))}
    >
      <span className="route-alert-text">
        <span className="route-alert-title">{t('Attention')}</span>
        {words?.facts.length ? (
          <span className="route-alert-detail attention-facts">
            {/* A space between them, where a line may break. */}
            {words.facts.flatMap((fact, i) => [
              i ? ' ' : '',
              <span key={fact}>{t(fact)}</span>,
            ])}
          </span>
        ) : null}
        {words?.lines.map((line) => (
          <span key={line} className="route-alert-detail">
            {t(line)}
          </span>
        ))}
      </span>
    </RouteAlert>
  );
}
function Alerts() {
  const route = useStore(planner, (view) => view.route);
  const shorter = useStore(planner, (view) => view.shorter);
  const units = useStore(device, (view) => view.distance);
  const extra =
    route && shorter
      ? distanceLabel(route.distance - shorter.distance, units, locale())
      : '';
  return (
    <>
      <AttentionAlert />
      <RouteAlert
        id="ferry-alert"
        icon="ferry"
        shown={!!route?.steps.some(({ kind }) => kind === 'ferry')}
        press={() => analyses.ask((all) => all.showColoring('crossings'))}
      >
        <span className="route-alert-title">
          {t('This route uses a ferry.')}
        </span>
      </RouteAlert>
      <RouteAlert
        id="detour-alert"
        icon="alert"
        shown={extra !== ''}
        press={() => planner.avoidUnpaved(false)}
      >
        <span className="route-alert-text">
          <span className="route-alert-title">
            {t(`Avoiding unpaved roads adds ${extra}.`)}
          </span>
          <span className="route-alert-detail">{t('Allow unpaved roads')}</span>
        </span>
      </RouteAlert>
    </>
  );
}

/** Trip options and the notices they explain, in one card (#303). */
export function TripCard() {
  return (
    <div id="trip-card" className="trip-card">
      <details id="trip-options" className="trip-options">
        <summary>
          <span>{t('Trip options')}</span>
          <Icon name="clock" />
          <TripLine />
        </summary>
        <Departure />
        <Speed />
        <Roads />
      </details>
      <Alerts />
    </div>
  );
}
