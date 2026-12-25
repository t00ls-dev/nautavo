import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { FIELD, focusQuietly, watchInput } from '../../src/focus-ring';
import { areaAt } from '../../src/app-nav';
import type { AppArea, AreaEntry } from './areas';

const reachable = (element: HTMLElement | null | undefined) =>
  !!element?.isConnected &&
  element.getClientRects().length > 0 &&
  !element.closest('[inert], [hidden]');
/** The area an element is in, if it is in one. */
function areaWith(element: HTMLElement): AppArea | null {
  if (element.closest('#sheet, .map-container')) return 'plan';
  const section = element.closest('.app-area');
  return section && areaAt(`/${section.id.replace(/-area$/, '')}`);
}
export const areaTitle = (area: AppArea) =>
  document.querySelector<HTMLElement>(
    area === 'plan' ? '#route-panel > h1' : `#${area}-title`,
  );

/**
 * Where the focus goes as the area changes, by the rules of
 * src/app-areas.ts: back to where it was in that area, unless `entryRef` says
 * otherwise, else to the area's title, and never to a field. The first area
 * shown takes none.
 */
export function useAreaFocus(
  area: AppArea,
  entryRef: RefObject<AreaEntry>,
): void {
  const last = useRef(new Map<AppArea, HTMLElement>());
  const shown = useRef(area);
  useEffect(() => {
    watchInput();
    const remember = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLElement)) return;
      const of = areaWith(target);
      if (of) last.current.set(of, target);
    };
    document.addEventListener('focusin', remember);
    return () => document.removeEventListener('focusin', remember);
  }, []);
  useLayoutEffect(() => {
    if (shown.current === area) return;
    const { restore = true, focus, from } = entryRef.current;
    entryRef.current = {};
    // An iPhone gives a link no focus as it is tapped.
    if (from) last.current.set(shown.current, from);
    shown.current = area;
    const field = document.activeElement;
    if (field instanceof HTMLElement && field.matches(FIELD)) field.blur();
    const back = restore ? last.current.get(area) : undefined;
    const target =
      [
        focus ? document.getElementById(focus) : null,
        back?.matches(FIELD) ? null : back,
        areaTitle(area),
      ].find(reachable) ?? document.getElementById('nav-plan');
    if (target) focusQuietly(target);
  }, [area, entryRef]);
}
