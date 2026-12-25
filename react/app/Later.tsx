import type { ReactNode } from 'react';
import { Store } from '../session/store';
import { activity, planner } from './sessions';
import { useStore } from './use-store';

class Behind extends Store<{ drawn: boolean }> {
  constructor() {
    super({ drawn: false });
  }
  draw(): void {
    this.show({ drawn: true });
  }
}
/** What `Later` holds, drawn once the first screen is (react/app/main.tsx). */
export const behind = new Behind();

/**
 * A part of Plan that shows nothing while no point is set and no activity
 * open: it is not in the page's HTML, which would hold back all that comes
 * after it, but drawn right after the first screen, before anyone can come to
 * it, or with the first point or activity, if that is sooner.
 */
export function Later({ children }: { children: ReactNode }) {
  const drawn = useStore(behind, (view) => view.drawn);
  const used = useStore(planner, ({ points }) =>
    points.some(({ coord }) => coord),
  );
  const open = useStore(activity, (view) => view.open !== null);
  return drawn || used || open ? children : null;
}
