import { favoriteDialog, type FavoriteEdit } from '../favorite-dialog';
import { getPosition, gpsPoint, positionView } from '../location';
import type { Favorite } from '../saved-routes';
import { defaultPhotonUrl, searchAddress } from '../search';
import { notify, say } from '../snackbar';
import { adjustOnMap, canAdjust, favorites, map, planner } from './sessions';
import { areaOf, type ShowArea } from './areas';

/** What opens the sheet again after its place was adjusted on the map. */
let awaited: (() => void) | undefined;
/** Saved shows again, by whatever way: the favorite left for the map too. */
export function returnToFavorite(): void {
  requestAnimationFrame(() => {
    if (areaOf(location.pathname) !== 'saved') return;
    awaited?.();
    awaited = undefined;
  });
}
/** The sheet of src/favorite-dialog.ts, wired the first time it opens. */
let sheet: ReturnType<typeof favoriteDialog> | undefined;
function open(edit: FavoriteEdit, show: ShowArea): void {
  sheet ??= favoriteDialog({
    base: () => defaultPhotonUrl,
    center: () => map.center(),
    search: (query) =>
      searchAddress(query, planner.current.state.nominatim, map.center()),
    locate: async () => gpsPoint(positionView(await getPosition()).center),
    pick: (coord, done) => {
      // No map to go to: the place stays as it was found.
      if (!canAdjust()) return done(coord);
      show('plan');
      // The history moving by itself, by Back or a link, ends the pick too:
      // only Confirm and Cancel go back from here.
      let moved = false;
      const move = () => (moved = true);
      addEventListener('popstate', move, { capture: true });
      adjustOnMap(coord, (chosen) => {
        removeEventListener('popstate', move, { capture: true });
        awaited = () => done(chosen);
        if (areaOf(location.pathname) === 'saved') returnToFavorite();
        else if (areaOf(location.pathname) === 'plan' && !moved) history.back();
      });
    },
  });
  awaited = undefined;
  sheet(edit);
}
const SAVED = 'Favorite saved on this device.';

export function addFavorite(show: ShowArea): void {
  open(
    {
      title: 'Add favorite',
      name: '',
      kind: 'place',
      save: (...place) => favorites.add(...place),
      saved: () =>
        notify({
          kind: 'success',
          message: SAVED,
          from: document.getElementById('add-favorite')!,
        }),
    },
    show,
  );
}
export function changeFavorite(favorite: Favorite, show: ShowArea): void {
  const { name, kind, coord, place } = favorite;
  open(
    {
      title: 'Edit favorite',
      name,
      kind: kind ?? 'place',
      coord,
      place,
      save: (...[name, kind, coord, place]) =>
        favorites.change(favorite, name, kind, coord, place),
      // Its row shows the change, with a notice showing left as it is.
      saved: () => say(SAVED),
    },
    show,
  );
}
