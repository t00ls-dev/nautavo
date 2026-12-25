import { compactLayout, sheetCoversMap } from '../../../src/panel';
import { readSession, SESSION, writeSession } from '../../../src/preferences';
import { Store } from '../../session/store';

/** The heights of the panel: a sheet on phones, open or not on wide screens. */
export const SIZES = ['closed', 'half', 'full'] as const;
export type Size = (typeof SIZES)[number];

/** The route's tabs, by the element each shows. */
export const TABS = [
  'points-section',
  'itinerary',
  'weather-section',
  'elevation',
] as const;
export type Tab = (typeof TABS)[number];

/** How high the panel is, kept while the tab is (src/panel.ts), and what it
 * shows of the route. */
export class PanelStore extends Store<{ size: Size; tab: Tab }> {
  constructor() {
    super({ size: 'half', tab: 'points-section' });
  }
  start(): void {
    const full = readSession(SESSION.panelSize) === 'full';
    if (readSession(SESSION.panelOpen) === 'false')
      this.show({ size: 'closed' });
    else if (full) this.show({ size: 'full' });
  }
  get size(): Size {
    return this.snapshot().size;
  }
  /** A height the traveler gave it, or one of the app's own (`keep` false). */
  set(size: Size, keep = true): void {
    if (keep) {
      writeSession(SESSION.panelOpen, String(size !== 'closed'));
      if (size !== 'closed') writeSession(SESSION.panelSize, size);
    }
    this.show({ size });
  }
  toggle(): void {
    this.set(this.size === 'closed' ? 'half' : 'closed');
  }
  /** Shows a tab, opening the panel if it is closed. */
  choose(tab: Tab): void {
    this.show({ tab });
    if (this.size === 'closed') this.toggle();
  }
  /** Leaves the map in view where the open sheet covers it. */
  revealMap(): void {
    if (this.size !== 'closed' && sheetCoversMap()) this.set('closed');
  }
  /** Leaves the whole map to a place looked for on it, on any phone. */
  leaveToMap(): void {
    if (this.size !== 'closed' && compactLayout()) this.set('closed');
  }
}
