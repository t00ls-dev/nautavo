import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { MAX_POINTS } from '../../core';
import { byId } from '../../dom';
import { focusQuietly } from '../../focus-ring';
import { t } from '../../i18n';
import { setPlanEmpty } from '../../panel';
import { setupPointOrder } from '../../point-order';
import {
  EMPTY_PROMPT,
  planEmpty,
  saysReady,
} from '../../session/planner-session';
import { useArea } from '../areas';
import { Brand } from '../Brand';
import { chooseFile } from '../choose-file';
import { Icon, IconButton } from '../Icon';
import { Later } from '../Later';
import { replay } from '../on-demand';
import { activity, chooseOnMap, map, panel, planner } from '../sessions';
import { useOffline, useStore } from '../use-store';
import { ActivityPanel, useActivity } from './ActivityPanel';
import { Beneath } from './Beneath';
import { ExportMenu } from './ExportMenu';
import { ImportFile } from './ImportFile';
import { MapSection } from './MapSection';
import { closeMenus, PointField } from './PointField';
import { RouteDetails, RouteTabs } from './RouteTabs';
import { SaveRoute } from './SaveRoute';
import { RouteTitle, Summary, useFigures } from './Summary';
import { TripCard } from './TripCard';
import { usePanel } from './use-panel';

/** The panel's handle, which on a phone says what the closed sheet hides. */
function PanelHandle({ open }: { open: boolean }) {
  const status = useStore(planner, (view) => view.status);
  const tooLarge = useStore(planner, (view) => view.hash === '');
  const figures = useFigures();
  const recording = useActivity();
  const saying = status.text !== '' && !saysReady(status.text);
  return (
    <button
      id="panel-toggle"
      type="button"
      className={`${status.error ? 'error' : ''} ${saying ? 'saying' : ''}`}
      aria-controls="route-panel"
      aria-expanded={open}
      aria-describedby="peek-name"
      title={t('Route panel')}
    >
      <span className="sheet-handle" aria-hidden="true" />
      <span className="sr-only">{t('Route panel')}</span>
      <span className="peek" aria-hidden="true">
        <strong id="peek-name">
          {recording ? t(recording.name) : figures ? <RouteTitle /> : null}
        </strong>
        <span id="peek-main">
          {recording
            ? recording.peek
            : figures && `${figures.distance} · ${figures.time}`}
        </span>
        <span
          id="peek-status"
          data-empty-prompt={status.text === EMPTY_PROMPT ? '' : undefined}
        >
          {t(status.text)}
        </span>
        <span id="peek-address" hidden={!tooLarge}>
          {t('Reloading may lose this route')}
        </span>
      </span>
      <Icon name="sidebar" />
    </button>
  );
}

/**
 * The status as screen readers hear it. The panel's own line says it while the
 * panel is open; closed, that line is not rendered and says nothing, so what
 * comes meanwhile is said here, and not again as the panel opens.
 */
function useStatusSaid(open: boolean) {
  const status = useStore(planner, (view) => view.status);
  /** What the panel closed on, and the last one shown while it was closed. */
  const [closedOn, setClosedOn] = useState(open ? null : status);
  const [past, setPast] = useState(closedOn);
  if (open !== (closedOn === null)) setClosedOn(open ? null : status);
  if (!open && past !== status) setPast(status);
  const closed = !open && closedOn !== null;
  return {
    /** The status line has nothing new to say. */
    past: status.unsaid || status === past,
    whileClosed:
      closed && status !== closedOn && !status.unsaid ? status.text : '',
  };
}

function StatusRow({ past }: { past: boolean }) {
  const status = useStore(planner, (view) => view.status);
  const failed = useStore(planner, (view) => view.failed);
  const waiting = useStore(planner, (view) => view.waiting);
  // An imported track is compared with the roads only as it is asked to be.
  const imported = useStore(planner, (view) => view.isImported);
  const stopped = useStore(
    planner,
    (view) =>
      view.locked ||
      view.pending ||
      view.aligning ||
      view.points.some(({ coord }) => !coord),
  );
  return (
    <div className="status-row">
      <p
        id="status"
        role="status"
        aria-live={past ? 'off' : 'polite'}
        className={status.error ? 'error' : ''}
        data-empty-prompt={status.text === EMPTY_PROMPT ? '' : undefined}
        data-quiet={saysReady(status.text) ? '' : undefined}
      >
        {t(status.text)}
      </p>
      <IconButton
        id="calculate"
        className="ghost"
        icon="refresh"
        label={failed ? 'Try again' : 'Calculate route'}
        hidden={!failed && !imported}
        disabled={stopped}
        onClick={() => {
          if (failed) planner.retry();
          else void planner.align();
        }}
      />
      <IconButton
        id="cancel-route"
        className="ghost"
        icon="close"
        label="Cancel"
        hidden={!waiting}
        onClick={() => planner.cancel()}
      />
    </div>
  );
}

/** The empty planner's ways to start. */
function StartOptions() {
  const locked = useStore(planner, (view) => view.locked);
  return (
    <section
      id="start-options"
      className="start-options"
      aria-labelledby="start-title"
    >
      <h2 id="start-title" className="sr-only">
        {t('Or start from')}
      </h2>
      <button
        id="start-map"
        type="button"
        disabled={locked}
        onClick={() => chooseOnMap(0)}
      >
        <Icon name="map" />
        <strong>{t('Choose on map')}</strong>
        <span>{t('Place the start with the crosshair')}</span>
        <Icon name="chevron" className="action-chevron" />
      </button>
      <button
        id="start-import"
        type="button"
        disabled={locked}
        onClick={chooseFile}
      >
        <Icon name="upload" />
        <strong>{t('Import a file')}</strong>
        <span>{t('GPX, FIT or TCX')}</span>
        <Icon name="chevron" className="action-chevron" />
      </button>
    </section>
  );
}

/** The points and what changes them all. */
function Points({ open }: { open: boolean }) {
  const { area } = useArea();
  const canSearch = open && area === 'plan';
  const list = useRef<HTMLOListElement>(null);
  const points = useStore(planner, (view) => view.points);
  const selected = useStore(planner, (view) => view.selected);
  const locked = useStore(planner, (view) => view.locked);
  useEffect(() => {
    setupPointOrder(list.current!, {
      enabled: () => !planner.snapshot().locked,
      start: closeMenus,
      // It gives the grip its focus back, in the place it has by then.
      moved: (from, to) => flushSync(() => planner.move(from, to)),
    });
  }, []);
  // Between the two points, or beside what else changes more of them.
  const two = points.length === 2;
  const reverse = (
    <IconButton
      id="reverse"
      className={two ? '' : 'ghost'}
      icon="swap"
      label="Reverse"
      only={two}
      disabled={locked}
      onClick={() => planner.reverse()}
    />
  );
  return (
    <section
      id="points-section"
      className="points-section"
      role="tabpanel"
      aria-labelledby="points-title"
    >
      <div className="section-line">
        <h2 id="points-title">{t('Points')}</h2>
        <span id="point-count">{t(`${points.length} points`)}</span>
      </div>
      <div className={`point-box ${two ? 'two' : ''}`}>
        <ol ref={list} id="points">
          {points.map((point, index) => (
            <PointField
              key={point.key}
              point={point}
              index={index}
              last={points.length - 1}
              selected={index === selected}
              locked={locked}
              canSearch={canSearch}
            />
          ))}
        </ol>
        {two ? reverse : null}
      </div>
      <div className="inline-actions">
        <IconButton
          id="add"
          className="ghost"
          icon="plus"
          label="Add stop"
          disabled={locked || points.length >= MAX_POINTS}
          onClick={() => planner.add()}
        />
        {two ? null : reverse}
        <IconButton
          id="roundtrip"
          className="ghost"
          icon="roundtrip"
          label="Round trip"
          disabled={locked}
          onClick={() => planner.roundTrip()}
        />
      </div>
    </section>
  );
}

/** Replays the recording open, in place of the route's own actions. */
function PlayActivity() {
  const open = useStore(activity, (view) => view.open);
  return (
    <button
      id="activity-replay"
      className="primary"
      type="button"
      hidden={!open}
      onClick={({ currentTarget }) => {
        if (open) replay(open, currentTarget);
      }}
    >
      {t('Play activity')}
    </button>
  );
}

function LockNotice() {
  const locked = useStore(planner, (view) => view.locked);
  return (
    <div
      id="lock-notice"
      className="notice warning lock-notice"
      hidden={!locked}
    >
      <p>{t('Route locked. Map, export and sharing still work.')}</p>
      <button
        id="unlock"
        type="button"
        onClick={() => {
          planner.lock(false);
          // Upright phones keep the lock in the More map tools menu.
          const more = document.getElementById('map-more')!;
          (more.offsetParent ? more : document.getElementById('lock')!).focus();
        }}
      >
        {t('Unlock editing')}
      </button>
    </div>
  );
}

/** What the route on screen cannot count on: the connection, its address. */
function Notices() {
  const offline = useOffline();
  const tooLarge = useStore(planner, (view) => view.hash === '');
  const ready = useStore(planner, (view) => view.route !== null);
  const lost =
    'This route is too large for the page address. Reloading the page may lose your changes';
  return (
    <>
      <div
        id="offline-notice"
        className="notice warning"
        role="status"
        hidden={!offline}
      >
        <p>
          {t(
            'You are offline. The route on screen and saved routes still work; routing, search, weather, elevation and surface need a connection.',
          )}
        </p>
      </div>
      <div
        id="address-notice"
        className="notice warning"
        role="status"
        hidden={!tooLarge}
      >
        <p>
          {t(ready ? `${lost}: save the route or export a file.` : `${lost}.`)}
        </p>
      </div>
    </>
  );
}

/** The classes of the page the stylesheet lays Plan out by. */
function usePageClasses() {
  const empty = useStore(planner, planEmpty);
  const shown = useStore(planner, (view) => view.route !== null);
  useLayoutEffect(() => {
    setPlanEmpty(empty);
    // The route of a file takes the place of the button pressed for it.
    if (!empty && document.activeElement?.id === 'start-import')
      focusQuietly(byId('import'));
    document.body.classList.toggle('route-shown', shown);
  }, [empty, shown]);
}

/** Undo and Redo by the keyboard, only where the route shows. */
function UndoKeys() {
  const active = useArea().area === 'plan';
  useEffect(() => {
    if (!active) return;
    const press = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (
        !(event.ctrlKey || event.metaKey) ||
        (event.target as Element).closest?.('input, textarea')
      )
        return;
      const redo = key === 'z' ? event.shiftKey : key === 'y' && event.ctrlKey;
      if (key !== 'z' && !redo) return;
      event.preventDefault();
      if (redo) planner.redo();
      else planner.undo();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [active]);
  return null;
}

/** Plan's head: the brand is in the area that shows. */
function Head() {
  const shown = useArea().area === 'plan';
  return <header>{shown ? <Brand link /> : null}</header>;
}

/** Plan: the panel and the map, in place whatever area shows. */
export function PlanArea() {
  const { area } = useArea();
  useLayoutEffect(() => {
    if (area !== 'plan') map.cancelPlacing();
  }, [area]);
  const sheet = useRef<HTMLDivElement>(null);
  const open = usePanel(sheet);
  const tab = useStore(panel, (view) => view.tab);
  const { past, whileClosed } = useStatusSaid(open);
  usePageClasses();
  return (
    <>
      <UndoKeys />
      <Beneath ref={sheet} id="sheet" className="sheet">
        <Head />
        <PanelHandle open={open} />
        <p className="sr-only" role="status">
          {t(whileClosed)}
        </p>
        <aside
          id="route-panel"
          aria-label={t('Plan your route')}
          data-tab={tab}
          hidden={!open}
        >
          <h1 className="sr-only" tabIndex={-1}>
            {t('Plan your route')}
          </h1>
          <Later>
            <ActivityPanel />
            <LockNotice />
          </Later>
          <h2 id="plan-title" className="plan-title">
            {t('Plan a route')}
          </h2>
          <Later>
            <Summary />
            <TripCard />
            <RouteTabs />
          </Later>
          <Points open={open} />
          <StartOptions />
          <StatusRow past={past} />
          <Notices />
          <RouteDetails />
        </aside>
        <div id="action-bar" className="action-bar">
          <div className="export-actions">
            <Later>
              <PlayActivity />
              <SaveRoute />
              <ExportMenu />
            </Later>
            <ImportFile />
          </div>
        </div>
      </Beneath>
      <MapSection />
    </>
  );
}
