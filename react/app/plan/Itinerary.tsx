import { useEffect, useRef, type ReactNode } from 'react';
import {
  highways,
  localSections,
  type Coord,
  type Route,
  type Step,
} from '../../../src/core';
import { t } from '../../../src/i18n';
import {
  maneuverIcon,
  maneuverPositions,
  maneuverText,
  shortRoadName,
  stepToward,
  towardText,
} from '../../../src/maneuvers';
import {
  distanceLabel,
  milepostLabel,
  stepDistanceLabel,
} from '../../../src/units';
import { isImportedRoute } from '../../../src/track-legs';
import { Icon } from '../Icon';
import { locale } from '../locale';
import { clearMap, device, map, panel, planner } from '../sessions';
import { useStore } from '../use-store';

/** What a step says: its turn, its road and where the sign there leads. */
function wordsOf(step: Step) {
  const road = t(step.name);
  const toward = stepToward(step);
  const nameless = step.name === 'Unnamed road';
  return {
    turn: t(maneuverText(step) ?? ''),
    road,
    // Its number is in the chips above, unless it is all the road has.
    shown: step.ref && nameless ? step.ref : shortRoadName(road),
    nameless: nameless && !step.ref,
    branch: step.branch ?? '',
    toward: toward ? t(towardText(toward)) : '',
  };
}

/** One step: where it is on the route, the turn, the road and its length. */
function StepRow({
  step,
  at,
  placed,
}: {
  step: Step;
  /** Along the route, null when unknown. */
  at: number | null;
  /** Some step of the route has its place, so there is a column for them. */
  placed: boolean;
}) {
  const units = useStore(device, (view) => view.distance);
  const arrow = maneuverIcon(step);
  const { turn, road, shown, nameless, branch, toward } = wordsOf(step);
  const length = stepDistanceLabel(step.distance, units, locale());
  const place = at === null ? '' : milepostLabel(at, units, locale());
  const whole = [turn, step.ref, road, branch, toward, length]
    .filter(Boolean)
    .join(' · ');
  const sign =
    branch || toward ? (
      <>
        {branch ? <span className="sign-route">{branch}</span> : null}
        {branch ? ' ' : null}
        {toward}
      </>
    ) : null;
  // The spaces keep the words apart when the text is copied or read out.
  const row = (
    <span className={`step-row ${placed ? '' : 'no-position'}`}>
      {placed ? (
        <span className="milepost">{place ? `${place} ` : ''}</span>
      ) : null}
      {arrow ? (
        <Icon
          name={arrow.name}
          className={`maneuver-icon ${arrow.mirror ? 'mirror' : ''}`}
        />
      ) : (
        <span className="maneuver-icon" />
      )}
      <span className="step-text">
        {turn ? <span className="maneuver">{turn}</span> : null}
        {turn ? ' ' : null}
        <span className="step-detail">
          <span className="step-road">{nameless && sign ? sign : shown}</span>{' '}
          <span className="step-length">{length}</span>
        </span>
        {!nameless && sign ? ' ' : null}
        {!nameless && sign ? <span className="step-toward">{sign}</span> : null}
      </span>
    </span>
  );
  const show = (coord: Coord) => {
    clearMap();
    map.showTurn(coord);
  };
  if (!step.at)
    return (
      <div className="step-item" title={whole}>
        {row}
      </div>
    );
  return (
    <button
      type="button"
      className="step-item maneuver-link"
      title={whole}
      aria-controls="map"
      aria-label={`${t('Show on map')}: ${place ? `${place} · ` : ''}${whole}`}
      onClick={() => show(step.at!)}
    >
      {row}
    </button>
  );
}

/** The local roads left on a route that prefers the main ones. */
function LocalRoads({ sections }: { sections: Step[] }) {
  const units = useStore(device, (view) => view.distance);
  const own = useRef<HTMLButtonElement>(null);
  if (!sections.length) return null;
  const length = distanceLabel(
    sections.reduce((sum, { distance }) => sum + distance, 0),
    units,
    locale(),
  );
  const review = () => {
    const first = own
      .current!.closest('details')!
      .querySelector<HTMLElement>('.local-road');
    first?.scrollIntoView({ block: 'nearest' });
    (first?.querySelector('button') ?? first)?.focus({ preventScroll: true });
  };
  return (
    <>
      <p className="hint">
        {t('Highlighted roads are local sections to review.')}
      </p>
      <button
        ref={own}
        type="button"
        className="warning info review-link"
        onClick={review}
      >
        {t(
          sections.length === 1
            ? `1 local road section · ${length}`
            : `${sections.length} local road sections · ${length}`,
        )}
      </button>
    </>
  );
}

function Steps({ route }: { route: Route }) {
  // The turns come after the route, at times, into the same steps.
  const { text } = useStore(planner, (view) => view.directions);
  const prefersMain = useStore(planner, (view) => view.prefersMainRoads);
  const { steps } = route;
  const local = prefersMain ? localSections(steps) : [];
  const positions = maneuverPositions(route, !isImportedRoute(route));
  const placed = positions.some((at) => at !== null);
  return (
    <>
      <p id="directions-status" className="hint" hidden={!text}>
        {t(text)}
      </p>
      <LocalRoads sections={local} />
      <div className="chips">
        {highways(steps).map((ref) => (
          <span key={ref}>{ref}</span>
        ))}
      </div>
      <ul>
        {steps.map((step, n) =>
          step.distance > 0 ? (
            <li
              // Nothing else tells two steps of a route apart.
              key={n}
              className={local.includes(step) ? 'local-road' : undefined}
            >
              <StepRow step={step} at={positions[n]} placed={placed} />
            </li>
          ) : null,
        )}
      </ul>
    </>
  );
}

/** One of the route's analyses, open while its tab is the one chosen. */
export function TabSection({
  tab,
  title,
  children,
  ...details
}: {
  tab: 'itinerary' | 'weather-section';
  title: string;
  children: ReactNode;
} & Omit<React.ComponentProps<'details'>, 'title'>) {
  const open = useStore(panel, (view) => view.tab === tab);
  return (
    <details
      {...details}
      open={open}
      onToggle={({ currentTarget }) => {
        // Opened or closed by its own line, or by a search in the page.
        const chosen = panel.snapshot().tab === tab;
        if (currentTarget.open && !chosen) panel.choose(tab);
        else if (!currentTarget.open && chosen) panel.choose('points-section');
      }}
    >
      <summary>{t(title)}</summary>
      {children}
    </details>
  );
}

/**
 * The route's turns. Those a route came without are asked for only while this
 * is open; opened again, once more if they had failed.
 */
export function Itinerary() {
  const route = useStore(planner, (view) => view.route);
  const open = useStore(panel, (view) => view.tab === 'itinerary');
  const directions = useStore(planner, (view) => view.directions);
  const opened = useRef(false);
  useEffect(() => {
    if (open && route) void planner.addDirections(route, !opened.current);
    opened.current = open;
  }, [open, route, directions]);
  const count = route?.steps.filter(({ distance }) => distance > 0).length;
  return (
    <div id="itinerary">
      <TabSection
        tab="itinerary"
        title={`Itinerary (${count ?? 0})`}
        className="road-list"
      >
        {route ? <Steps route={route} /> : null}
      </TabSection>
    </div>
  );
}
