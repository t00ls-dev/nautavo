import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { t } from '../../i18n';
import { COMPACT, UPRIGHT } from '../../panel';
import { popupMenu } from '../../popup-menu';
import { Icon, IconButton } from '../Icon';
import { map, planner } from '../sessions';
import { useMedia, useStore } from '../use-store';

const LAYERS = [
  ['standard', 'Standard'],
  ['topographic', 'Topographic'],
  ['satellite', 'Satellite'],
] as const;
function LayersMenu() {
  return (
    <div
      id="layers-menu"
      role="menu"
      aria-label={t('Layers and analyses')}
      hidden
    >
      <div className="layer-options" role="group" aria-label={t('Base map')}>
        {LAYERS.map(([layer, label]) => (
          <button
            key={layer}
            type="button"
            role="menuitemradio"
            data-layer={layer}
            aria-checked={layer === 'standard'}
          >
            <span
              className={`layer-thumb layer-thumb-${layer}`}
              aria-hidden="true"
            />
            {t(label)}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Undo and Redo. A step that leaves the button pressed unavailable hands its
 * focus on, to the other one, Lock editing or a point's field, the first that
 * can take it, rather than losing it to the page.
 */
function History() {
  const canUndo = useStore(planner, (view) => view.canUndo);
  const canRedo = useStore(planner, (view) => view.canRedo);
  const undo = useRef<HTMLButtonElement>(null);
  const redo = useRef<HTMLButtonElement>(null);
  const step = (
    button: HTMLButtonElement,
    other: HTMLButtonElement,
    take: () => void,
  ) => {
    const focused = document.activeElement === button;
    flushSync(take);
    if (!focused || !button.disabled) return;
    [
      other,
      document.getElementById('lock')!,
      ...document.querySelectorAll<HTMLElement>('#points input'),
    ]
      .find(
        (element) =>
          !element.matches(':disabled') &&
          element.getClientRects().length > 0 &&
          getComputedStyle(element).visibility !== 'hidden',
      )
      ?.focus();
  };
  return (
    <div className="map-tool-group map-history">
      <IconButton
        ref={undo}
        id="undo"
        icon="undo"
        label="Undo"
        disabled={!canUndo}
        onClick={() => step(undo.current!, redo.current!, () => planner.undo())}
      />
      <IconButton
        ref={redo}
        id="redo"
        icon="redo"
        label="Redo"
        disabled={!canRedo}
        onClick={() => step(redo.current!, undo.current!, () => planner.redo())}
      />
    </div>
  );
}

/** Shown only on a turned map: its needle points to the map's north. */
function Compass() {
  const [turned, setTurned] = useState(0);
  useEffect(() => {
    // With the map's own frame, which already shows it turned.
    map.onTurned((degrees) =>
      flushSync(() => setTurned(Math.round(degrees * 10) / 10 || 0)),
    );
  }, []);
  return (
    <button
      type="button"
      id="compass"
      className="map-compass map-control icon-control icon-only"
      aria-label={t('North up')}
      title={t('North up')}
      hidden={!turned}
      onClick={() => {
        map.northUp();
        document.getElementById('map-more')?.focus();
      }}
    >
      <Icon
        name="compass"
        style={turned ? { transform: `rotate(${-turned}deg)` } : undefined}
      />
      <span className="button-label">{t('North up')}</span>
    </button>
  );
}

/**
 * The map alone on the whole screen or, where the browser gives no element
 * the screen (an iPhone), on the whole page.
 */
function FullScreen() {
  const [full, setFull] = useState(false);
  useEffect(() => {
    document.body.classList.toggle('map-fullscreen', full);
    const frame = requestAnimationFrame(() => map.resize());
    return () => cancelAnimationFrame(frame);
  }, [full]);
  useEffect(() => {
    const follow = () => setFull(!!document.fullscreenElement);
    const leave = ({ key }: KeyboardEvent) => {
      if (key === 'Escape' && !document.fullscreenElement) setFull(false);
    };
    document.addEventListener('fullscreenchange', follow);
    window.addEventListener('keydown', leave);
    return () => {
      document.removeEventListener('fullscreenchange', follow);
      window.removeEventListener('keydown', leave);
    };
  }, []);
  const toggle = () => {
    const onPage = () => setFull(!full);
    const container = document.querySelector('.map-container')!;
    if (document.fullscreenElement) document.exitFullscreen().catch(onPage);
    else if (full || !container.requestFullscreen) onPage();
    else container.requestFullscreen().catch(onPage);
  };
  return (
    <IconButton
      id="fullscreen"
      icon={full ? 'minimize' : 'maximize'}
      label="Full screen"
      aria-pressed={full}
      onClick={toggle}
    />
  );
}

/** Full screen, Fit route and Lock editing: in the column, or in a menu on phones. */
function MoreTools() {
  const locked = useStore(planner, (view) => view.locked);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  // The menu's own state is popupMenu's: React never writes it again.
  useEffect(() => {
    popupMenu(toggle.current!, menu.current!);
  }, []);
  return (
    <div className="map-more">
      <IconButton
        ref={toggle}
        id="map-more"
        icon="more"
        label="More map tools"
        aria-expanded="false"
        aria-controls="map-more-menu"
      />
      <div
        ref={menu}
        id="map-more-menu"
        className="map-tool-group map-more-menu"
        hidden
        onClick={({ detail }) => {
          // Chosen by the keyboard, the tool closed the menu it was in.
          if (!detail && toggle.current!.getClientRects().length)
            toggle.current!.focus();
        }}
      >
        <FullScreen />
        <IconButton
          id="fit"
          icon="route"
          label="Fit route"
          onClick={() => planner.frame()}
        />
        <IconButton
          id="lock"
          icon={locked ? 'lock' : 'unlock'}
          label="Lock editing"
          aria-pressed={locked}
          onClick={() => planner.lock(!locked)}
        />
      </div>
    </div>
  );
}

/** Short upright phones, where Undo and Redo stand beside the first tool, as
 * the compass does on every upright phone; the same query is in style.css. */
const TOOL_STRIP =
  '(max-width: 759px) and (min-height: 501px) and (max-height: 633px)';

/** The shortest of them, where More map tools stands beside it too. */
const TOOL_ROW =
  '(max-width: 759px) and (min-height: 501px) and (max-height: 539px)';

/**
 * The map's tools, in the order the screen shows them, which the keyboard
 * follows; `Layers`, `locate` and the credits are wired by src/.
 */
export function MapTools() {
  const phone = useMedia(COMPACT);
  const upright = useMedia(UPRIGHT);
  const strip = useMedia(TOOL_STRIP);
  const lowest = useMedia(TOOL_ROW);
  const column = useRef<HTMLDivElement>(null);
  // Short screens stand the tools in one row, which wraps beside the open
  // panel where the map is too narrow; what is below makes room (style.css).
  useEffect(() => {
    const tools = column.current!;
    const sizes = new ResizeObserver(() => {
      const row = getComputedStyle(tools).display === 'flex';
      const tops = new Set(
        ([...tools.children] as HTMLElement[])
          .filter((item) => item.getClientRects().length > 0)
          .map((item) => item.offsetTop),
      );
      document.body.classList.toggle('map-tools-wrapped', row && tops.size > 1);
    });
    sizes.observe(tools);
    return () => sizes.disconnect();
  }, []);
  const compass = <Compass key="compass" />;
  const locate = (
    <IconButton
      key="locate"
      id="locate"
      icon="locate"
      label="Use my location"
    />
  );
  const history = <History key="history" />;
  const more = <MoreTools key="more" />;
  return (
    <div id="map-corner-top-right" className="map-corner map-top-right">
      <div ref={column} className="map-action-control map-control">
        {upright ? compass : null}
        {strip ? history : null}
        {lowest ? more : null}
        <div key="tools" className="map-tool-group">
          {upright ? null : locate}
          <div key="layers" className="layer-control">
            <IconButton
              id="layers-toggle"
              icon="layers"
              label="Layers and analyses"
              aria-expanded="false"
              aria-controls="layers-menu"
              aria-haspopup="menu"
            />
            <LayersMenu />
          </div>
          {upright ? locate : null}
        </div>
        {strip ? null : history}
        {lowest ? null : more}
        {phone && !upright ? compass : null}
      </div>
      {phone ? null : compass}
      <div className="map-zoom map-control">
        <button
          type="button"
          id="zoom-in"
          className="map-zoom-in"
          aria-label={t('Zoom in')}
          title={t('Zoom in')}
          onClick={() => map.zoomBy(1)}
        >
          +
        </button>
        <button
          type="button"
          id="zoom-out"
          className="map-zoom-out"
          aria-label={t('Zoom out')}
          title={t('Zoom out')}
          onClick={() => map.zoomBy(-1)}
        >
          −
        </button>
      </div>
    </div>
  );
}
