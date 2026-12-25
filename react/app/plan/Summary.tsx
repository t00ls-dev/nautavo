import { useEffect, useLayoutEffect, useRef } from 'react';
import { meters, type Coord } from '../../../src/core';
import { fitLines } from '../../../src/field-place';
import { t } from '../../../src/i18n';
import { compactLayout, fitRouteActions } from '../../../src/panel';
import { summaryFigures } from '../../../src/summary-ui';
import {
  distanceLabel,
  elevationLabel,
  milepostLabel,
  shortDistanceLabel,
} from '../../../src/units';
import { Icon, IconButton } from '../Icon';
import { locale } from '../locale';
import { navigate, simulate } from '../on-demand';
import { titleName } from '../route-words';
import { analyses, clearMap, device, map, planner } from '../sessions';
import { useStore } from '../use-store';

/** Meters from a point to its road, above which the summary says so. */
const OFF_ROAD = 100;
/** Meters above which that is a warning, and not only information. */
const FAR_FROM_ROAD = 500;

/** The route's name, or its ends when it has none. */
export function RouteTitle() {
  const name = useStore(planner, (view) => view.name);
  const points = useStore(planner, (view) => view.points);
  if (name) return name;
  return (
    <>
      <span>{t(titleName(points[0]))}</span>
      <Icon name="right" />
      <span className="sr-only">{t('to')}</span>{' '}
      <span>{t(titleName(points.at(-1)!))}</span>
    </>
  );
}

/** The route's name, the summary's title on wide screens, edited in place. */
function RouteName() {
  const name = useStore(planner, (view) => view.name);
  const points = useStore(planner, (view) => view.points);
  const field = useRef<HTMLTextAreaElement>(null);
  const ends = `${t(titleName(points[0]))} → ${t(titleName(points.at(-1)!))}`;
  // The name given elsewhere (a saved route, undo) replaces what is typed.
  useLayoutEffect(() => {
    field.current!.value = name;
  }, [name]);
  // It wraps as a title does, as many lines as its width gives it.
  useLayoutEffect(() => fitLines(field.current!), [name, ends]);
  useEffect(() => {
    const widths = new ResizeObserver(() => fitLines(field.current!));
    widths.observe(field.current!);
    return () => widths.disconnect();
  }, []);
  return (
    <div className="gpx-name">
      <label htmlFor="route-name">{t('Route name')}</label>
      <textarea
        ref={field}
        id="route-name"
        maxLength={160}
        rows={1}
        placeholder={ends}
        defaultValue={name}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          event.currentTarget.blur();
        }}
        onInput={({ currentTarget }) => {
          const { value } = currentTarget;
          if (/[\r\n]/.test(value))
            currentTarget.value = value.replace(/[\r\n]+/g, ' ');
          fitLines(currentTarget);
        }}
        onBlur={({ target }) => {
          const typed = target.value.trim();
          if (typed !== planner.snapshot().name) planner.rename(typed);
        }}
      />
      <Icon name="edit" />
    </div>
  );
}

/** The distance, the time and the arrival of the route on screen, or null. */
export function useFigures() {
  const route = useStore(planner, (view) => view.route);
  const departure = useStore(planner, (view) => view.departure);
  const speedKmh = useStore(device, (view) => view.speedKmh);
  return (
    route &&
    summaryFigures(route, speedKmh, Date.parse(departure ?? ''), locale())
  );
}

/** Simulate and Navigate: with the route's title, as much as fits of them. */
function RouteActions() {
  const ready = useStore(
    planner,
    ({ route, pending }) => route !== null && !pending,
  );
  const wired = useRef(false);
  useEffect(() => {
    // It has no undo, and StrictMode runs effects twice in development.
    if (wired.current) return;
    wired.current = true;
    fitRouteActions();
  }, []);
  return (
    <>
      <button
        id="travel-route"
        type="button"
        className="icon-control"
        aria-label={t('Simulate route')}
        title={t('Simulate route')}
        disabled={!ready}
        onClick={simulate}
      >
        <Icon name="play" />
        <span className="button-label">{t('Simulate route')}</span>
        <span className="button-label-short">{t('Simulate')}</span>
      </button>
      <IconButton
        id="navigate"
        icon="navigate"
        label="Navigate"
        title={t('Start navigation')}
        disabled={!ready}
        onClick={navigate}
      />
    </>
  );
}

/** The ascent, asked for only by its button: a profile is a request. */
function Ascent() {
  const ascent = useStore(analyses, (view) => view.ascent);
  const loading = useStore(analyses, (view) => view.loadingAscent);
  const units = useStore(device, (view) => view.distance);
  if (ascent !== null)
    return <strong>{elevationLabel(ascent, units, locale())}</strong>;
  if (loading) return <strong aria-label={t('Loading elevation…')}>…</strong>;
  return (
    <button
      type="button"
      className="ascent-show"
      aria-label={t('Show ascent')}
      onClick={() => {
        // On wide screens the profile opens with it, under the map.
        if (!compactLayout())
          document.querySelector<HTMLDetailsElement>('#elevation')!.open = true;
        analyses.ask((all) => all.showAscent());
      }}
    >
      {t('Show')}
    </button>
  );
}

function Figures() {
  const figures = useFigures();
  if (!figures) return null;
  const { distance, time, arrival } = figures;
  const parts = arrival ? [time, arrival.day].filter((part) => part) : [];
  return (
    <dl className="stats">
      <div>
        <dt>{t('Distance')}</dt>
        <dd>
          <strong>{distance}</strong>
        </dd>
      </div>
      <div>
        <dt>{t('Ascent')}</dt>
        <dd id="summary-ascent">
          <Ascent />
        </dd>
      </div>
      <div>
        <dt>{t(arrival ? 'Arrival' : 'Time')}</dt>
        <dd>
          <strong>{arrival ? arrival.time : time}</strong>
          {parts.length ? (
            <span>
              {/* Each part whole: a narrow card breaks between them. */}
              {parts.flatMap((part, i) => [
                i ? ' · ' : '',
                <span key={part} className="stat-note-part">
                  {part}
                </span>,
              ])}
            </span>
          ) : null}
        </dd>
      </div>
    </dl>
  );
}

/** The points a road does not reach, and how far each is from its own. */
function OffTheRoad() {
  const route = useStore(planner, (view) => view.route);
  const points = useStore(planner, (view) => view.points);
  const units = useStore(device, (view) => view.distance);
  const far = (route?.snapped ?? [])
    .map((on, i) => {
      const coord: Coord | null | undefined = points[i]?.coord;
      return { number: i + 1, away: coord ? meters(on, coord) : 0 };
    })
    .filter(({ away }) => away > OFF_ROAD);
  if (!far.length) return null;
  const places = far.map(({ number, away }) => {
    const distance =
      away < 1000
        ? shortDistanceLabel(away, units)
        : distanceLabel(away, units, locale());
    return `point ${number} (${distance})`;
  });
  const warns = far.some(({ away }) => away > FAR_FROM_ROAD);
  return (
    <p className={warns ? 'warning' : 'warning info'}>
      {t(
        `Off the road: ${places.join(', ')}. The route uses the nearest road.`,
      )}
    </p>
  );
}

/** What an import left out of the file, and why. */
function LeftOut() {
  const left = useStore(planner, (view) => view.leftOut);
  const notes = [
    left?.far === 1
      ? '1 point far from the track was not imported.'
      : left?.far && `${left.far} points far from the track were not imported.`,
    left?.overLimit === 1
      ? '1 point past the 50-point limit was not imported.'
      : left?.overLimit &&
        `${left.overLimit} points past the 50-point limit were not imported.`,
  ].filter((note) => typeof note === 'string');
  return notes.map((note) => (
    <p key={note} className="warning info">
      {t(note)}
    </p>
  ));
}

/** What Calculate route found of an imported track, and the way back. */
function Alignment() {
  const alignment = useStore(planner, (view) => view.alignment);
  const units = useStore(device, (view) => view.distance);
  if (!alignment) return null;
  const { aligned, off } = alignment;
  const show = (coords: Coord[][]) => {
    clearMap();
    map.frameClose(coords.flat());
  };
  return (
    <>
      {aligned ? (
        <p className="track-fixed">
          {t('Track aligned to the roads.')}{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => planner.keepRecorded()}
          >
            {t('Keep the recorded track')}
          </button>
        </p>
      ) : null}
      {off.length ? (
        <div className="warning unfollowable">
          <p>
            {t(
              off.length === 1
                ? 'This route cannot be followed exactly in 1 place:'
                : `This route cannot be followed exactly in ${off.length} places:`,
            )}
          </p>
          <ul>
            {off.map(({ from, to, coords }) => {
              const place = [from, to]
                .map((at) => milepostLabel(at, units, locale()))
                .join('–');
              return (
                <li key={place}>
                  <button
                    type="button"
                    className="link-button"
                    aria-label={`${t('Show on map')}: ${place}`}
                    onClick={() => show(coords)}
                  >
                    {place}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </>
  );
}

export function Summary() {
  const shown = useStore(planner, (view) => view.route !== null);
  return (
    <section id="summary" aria-label={t('Route summary')} hidden={!shown}>
      <div className="summary-head">
        <RouteName />
        <h2 id="summary-title">
          <RouteTitle />
        </h2>
        <RouteActions />
      </div>
      <div id="summary-content">
        <Figures />
      </div>
      <div id="summary-notes">
        <OffTheRoad />
        <LeftOut />
        <Alignment />
      </div>
    </section>
  );
}
