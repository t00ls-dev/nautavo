import { createContext, use } from 'react';
import { areaAt, type Area } from '../../src/app-nav';

/** The app's areas (src/app-nav.ts): parts of one page, each at its address. */
export type AppArea = Area;
/** The area of an address; Plan for one this build does not offer. */
export function areaOf(path: string): AppArea {
  const area = areaAt(path);
  return area && (area !== 'account' || import.meta.env.ACCOUNTS)
    ? area
    : 'plan';
}

/** Where the focus goes as an area shows. */
export interface AreaEntry {
  /** Back to where it was left in it; its title otherwise. */
  restore?: boolean;
  /** To this element, by its id. */
  focus?: string;
  /** The link followed, which takes the focus on the way back. */
  from?: HTMLElement;
}
export type ShowArea = (area: AppArea, entry?: AreaEntry) => void;
export const AreaContext = createContext<{ area: AppArea; show: ShowArea }>({
  area: 'plan',
  show: () => undefined,
});
export const useArea = () => use(AreaContext);
