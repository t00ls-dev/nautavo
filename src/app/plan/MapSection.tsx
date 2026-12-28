import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { t } from '../../i18n';
import { setPlanEmpty } from '../../panel';
import { planEmpty, type PlannerView } from '../../session/planner-session';
import { useArea } from '../areas';
import { behind } from '../Later';
import { activity, analyses, device, map, planner, weather } from '../sessions';
import { useStore } from '../use-store';
import { Beneath } from './Beneath';
import { MapTools } from './MapTools';

/** Draws the route and its points on the map, only as they change. */
function drawRoute(): () => void {
  let drawn: Partial<PlannerView> = {};
  const draw = () => {
    const view = planner.snapshot();
    const changed = (...parts: (keyof PlannerView)[]) =>
      parts.some((part) => view[part] !== drawn[part]);
    const { route } = view;
    if (changed('route')) map.showRoute(route);
    if (changed('route', 'alignment'))
      map.showOffRoad(
        view.alignment?.off.flatMap(({ coords }) => coords) ?? [],
      );
    if (changed('points', 'selected', 'locked'))
      map.showPoints({
        points: view.points.map((point) =>
          point.typed ? { ...point, coord: null } : point,
        ),
        selected: view.selected,
        locked: view.locked,
      });
    // The light depends on the departure, the Attention on the road options.
    if (changed('route', 'departure', 'avoidsUnpaved')) analyses.follow();
    if (view.frame && changed('frame')) {
      setPlanEmpty(planEmpty(view));
      map.frame(view.frame.unlessShown);
    }
    drawn = view;
  };
  draw();
  return planner.subscribe(draw);
}
/** The weather of the cards shown, each time they are others. */
function drawWeather(): () => void {
  let drawn = weather.first.cards;
  const draw = () => {
    const { cards } = weather.snapshot();
    if (cards === drawn) return;
    drawn = cards;
    map.showWeather(cards.map(({ mark }) => mark));
  };
  draw();
  return weather.subscribe(draw);
}
/** An open activity takes the map; closing it gives the route's back. */
function drawActivity(): () => void {
  let drawn = activity.open;
  return activity.subscribe(() => {
    const { open } = activity;
    if (open === drawn) return;
    drawn = open;
    // Its charts have their place in the panel, which shows from now on.
    if (open) flushSync(() => behind.draw());
    map.showActivity(open);
    map.frame();
  });
}
/** What the preferences of the device change in what the map shows. */
function drawPreferences(): () => void {
  let { speedKmh, written } = device.snapshot();
  return device.subscribe(() => {
    const now = device.snapshot();
    if (now.written !== written) {
      map.rewrite();
      analyses.rewrite();
    } else if (now.speedKmh !== speedKmh) analyses.follow();
    ({ speedKmh, written } = now);
  });
}
/** The layers the map takes from the sessions, for as long as it shows. */
const LAYERS = [drawRoute, drawWeather, drawActivity, drawPreferences];

/**
 * What holds every control on the map. Outside Plan it disables them all at
 * once, over what each one says of itself, so in Plan each is as it was. A
 * control on the map belongs in it, and reads `[disabled]` for its own state
 * alone, `:disabled` for both.
 *
 * A modal dialog of the map (its credits) would stay over the other area with
 * its Close disabled, so it closes with Plan, before the new area takes the
 * focus (useAreaFocus, whose effect is a parent's and runs after this one).
 */
function MapControls({ children }: { children: ReactNode }) {
  const held = useRef<HTMLFieldSetElement>(null);
  const disabled = useArea().area !== 'plan';
  useLayoutEffect(() => {
    if (!disabled) return;
    for (const dialog of held.current!.querySelectorAll('dialog'))
      dialog.close();
  }, [disabled]);
  return (
    <fieldset
      ref={held}
      id="map-controls"
      role="presentation"
      disabled={disabled}
    >
      {children}
    </fieldset>
  );
}

/**
 * The map's place. The map itself is made once and lives outside React, which
 * draws only its tools; this element never leaves the page.
 */
export function MapSection() {
  const host = useRef<HTMLDivElement>(null);
  const awaits = useStore(planner, (view) => view.awaits);
  const locked = useStore(planner, (view) => view.locked);
  const selected = useStore(planner, (view) => view.selected);
  const last = useStore(planner, ({ points }) => points.length - 1);
  useEffect(() => {
    map.attach(host.current!);
    const stop = LAYERS.map((draw) => draw());
    return () => stop.forEach((end) => end());
  }, []);
  const target =
    selected === 0
      ? 'the start'
      : selected === last
        ? 'the destination'
        : `stop ${selected}`;
  return (
    <Beneath
      as="section"
      className="map-container"
      aria-label={t('Interactive map')}
    >
      <MapControls>
        <div id="elevation-strip" className="elevation-strip" />
        <div ref={host} id="map">
          <MapTools />
        </div>
      </MapControls>
      <div
        className="map-note"
        id="map-note"
        data-locked={locked ? '' : undefined}
        hidden={!awaits && !locked}
      >
        {t(
          locked
            ? 'Route locked. Unlock editing to change it.'
            : `Set ${target} on the map`,
        )}
      </div>
      <p id="map-no-gl" className="map-notice" hidden>
        {t(
          'This browser cannot draw the map. The panel still plans and exports the route.',
        )}
      </p>
      <p id="map-no-style" className="map-notice" hidden>
        {t('The map could not be loaded. The route still shows.')}
      </p>
      <p
        id="location-notice"
        className="map-notice"
        role="status"
        aria-live="polite"
        hidden
      />
    </Beneath>
  );
}
