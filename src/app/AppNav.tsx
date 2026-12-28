import { useEffect, useRef, type MouseEvent } from 'react';
import { finishTapAfterKeyboard, watchKeyboard } from '../screen-keyboard';
import {
  AREA_LOOKS,
  MORE,
  onControl,
  opensElsewhere,
  type NavArea,
} from '../app-nav';
import { focusQuietly } from '../focus-ring';
import { t } from '../i18n';
import type { IconName } from '../icons';
import { popupMenu } from '../popup-menu';
import { address } from './address';
import { useArea } from './areas';
import { Icon } from './Icon';
import { closeMenus } from './plan/PointField';
import { areaTitle } from './use-area-focus';
import { useStore, useTaken } from './use-store';

const PLACES = (Object.keys(AREA_LOOKS) as NavArea[]).filter(
  (area) => area !== 'account' || import.meta.env.ACCOUNTS,
);

/** A control's icon over its word. The word is the control's name too, and only
 * the control says it: a finger exploring with VoiceOver finds one element. */
function Face({ icon, label }: { icon: IconName; label: string }) {
  return (
    <>
      <Icon name={icon} />
      <span className="button-label" aria-hidden="true">
        {t(label)}
      </span>
    </>
  );
}

/**
 * An area's link: a step of the Router in the same document (`show`), and the
 * area's own address, with the route, for a new tab. The Router's own Link
 * would do no more here, and brings with it what loads data and forms.
 */
function AreaLink({ to, more = false }: { to: NavArea; more?: boolean }) {
  const { area, show } = useArea();
  const hash = useStore(address, (view) => view.hash);
  const taken = useTaken();
  const { icon, label } = AREA_LOOKS[to];
  const press = (event: MouseEvent) => {
    if (opensElsewhere(event.nativeEvent)) return;
    event.preventDefault();
    if (to !== area) show(to);
    // Chosen again in More, the area already shown: its title.
    else if (more) focusQuietly(areaTitle(to)!);
  };
  return (
    <a
      id={`${more ? 'more' : 'nav'}-${to}`}
      href={taken ? address.of(to, hash) : address.firstOf(to)}
      onClick={press}
      className={more ? undefined : 'icon-control'}
      aria-label={t(label)}
      aria-current={to === area ? 'page' : undefined}
    >
      <Face icon={icon} label={label} />
    </a>
  );
}

/**
 * A control answers for its whole part of the bar, for a finger exploring
 * with a screen reader, but a press on the blank below it is a tap outside
 * any control (`navControl`, src/app-nav.ts).
 */
function ignoreBlank(event: MouseEvent<HTMLElement>): void {
  const control = (event.target as Element).closest('a, button');
  // A keyboard's or a screen reader's press has no point.
  if (
    !control ||
    !event.detail ||
    onControl(control, event.clientX, event.clientY)
  )
    return;
  event.preventDefault();
  event.stopPropagation();
  event.currentTarget.dispatchEvent(
    new globalThis.MouseEvent('click', { bubbles: true }),
  );
}

export function AppNav() {
  const { area } = useArea();
  const bar = useRef<HTMLElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const showMore = useRef<(open: boolean) => void>(null);
  useEffect(() => {
    // They have no undo, and StrictMode runs effects twice in development.
    if (showMore.current) return;
    showMore.current = popupMenu(more.current!, menu.current!, { modal: true });
    // Opened in the page's HTML, before React.
    if (window.early?.more) showMore.current(true);
    watchKeyboard();
    finishTapAfterKeyboard(bar.current!);
  }, []);
  // The browser's own steps change the area too. Not as the page opens: a
  // point's menu may be there already, for what was typed before React.
  const shown = useRef(area);
  useEffect(() => {
    if (shown.current === area) return;
    shown.current = area;
    closeMenus();
    if (!menu.current!.hidden) showMore.current?.(false);
  }, [area]);
  return (
    <>
      <nav
        ref={bar}
        id="app-nav"
        className="app-nav"
        aria-label={t('Main')}
        onClickCapture={ignoreBlank}
        onClick={closeMenus}
      >
        {PLACES.map((place) => (
          <AreaLink key={place} to={place} />
        ))}
        <button
          ref={more}
          id="nav-more"
          type="button"
          className="icon-control"
          aria-label={t('More')}
          aria-expanded="false"
          aria-controls="more-menu"
        >
          <Face icon="more" label="More" />
        </button>
      </nav>
      <div
        ref={menu}
        id="more-menu"
        className="more-menu"
        role="group"
        aria-label={t('More')}
        hidden
      >
        {MORE.map((place) => (
          <AreaLink key={place} to={place} more />
        ))}
      </div>
    </>
  );
}
