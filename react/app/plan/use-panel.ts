import { useEffect, useLayoutEffect, type RefObject } from 'react';
import { map, panel } from '../sessions';
import { useStore } from '../use-store';
import { sheetGestures } from './sheet-gestures';

/**
 * The panel around the map: at the side on wide screens, a sheet on phones, at
 * the heights of src/panel.ts. True: it is open.
 */
export function usePanel(sheet: RefObject<HTMLElement | null>): boolean {
  const size = useStore(panel, (view) => view.size);
  useLayoutEffect(() => {
    const { classList } = document.body;
    classList.toggle('panel-closed', size === 'closed');
    classList.toggle('sheet-full', size === 'full');
    const frame = requestAnimationFrame(() => map.resize());
    return () => cancelAnimationFrame(frame);
  }, [size]);
  useEffect(() => {
    const watched = sheet.current!;
    const { classList, style } = document.body;
    const observer = new ResizeObserver(() => {
      const { height } = watched.getBoundingClientRect();
      style.setProperty('--sheet-height', `${height}px`);
      classList.toggle(
        'sheet-measured-closed',
        classList.contains('panel-closed'),
      );
    });
    observer.observe(watched);
    const unwire = sheetGestures(watched, panel);
    return () => {
      observer.disconnect();
      unwire();
    };
  }, [sheet]);
  return size !== 'closed';
}
