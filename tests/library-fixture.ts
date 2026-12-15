// Saved routes and favorites as the library keeps them, for the tests of
// the library, its backup and its sync.
import { deflateSync } from 'fflate';
import { defaults, toBase64Url, type Route } from '../src/core';
import {
  libraryKey,
  type Favorite,
  type SavedRoute,
} from '../src/saved-routes';

/** An entry's body as the device sends it to the account, of `json`. */
export const bodyOf = (json: string) =>
  toBase64Url(deflateSync(new TextEncoder().encode(json)));
/** A fixed id of the kind the library gives its entries. */
export const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const route: Route = {
  segments: [
    [
      [-22.9, -43.1],
      [-23, -43.2],
    ],
  ],
  steps: [],
  distance: 2000,
  duration: 120,
  provider: 'Test',
};
export function record(): SavedRoute {
  const state = defaults();
  state.name = 'Weekend';
  state.points = [
    { name: 'Start', coord: [-22.9, -43.1] },
    { name: 'End', coord: [-23, -43.2] },
  ];
  return {
    id: uuid(1),
    key: 'weekend',
    name: 'Weekend',
    state,
    route,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    changedAt: '2026-01-01T00:00:00.000Z',
  };
}
export const favorite = (name = 'Home', id = uuid(2)): Favorite => ({
  id,
  key: libraryKey(name),
  name,
  coord: [-22.93, -43.24],
  kind: 'place',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  changedAt: '2026-01-01T00:00:00.000Z',
});
