import { favoriteDialog, type FavoriteEdit } from '../favorite-dialog';
import { getPosition, gpsPoint, positionView } from '../location';
import type { Favorite } from '../saved-routes';
import { defaultPhotonUrl, searchAddress } from '../search';
import { notify, say } from '../snackbar';
import { favorites, map, planner } from './sessions';

/** The sheet of src/favorite-dialog.ts, wired the first time it opens. */
let sheet: ReturnType<typeof favoriteDialog> | undefined;
function open(edit: FavoriteEdit): void {
  sheet ??= favoriteDialog({
    base: () => defaultPhotonUrl,
    center: () => map.center(),
    search: (query) =>
      searchAddress(query, planner.current.state.nominatim, map.center()),
    locate: async () => gpsPoint(positionView(await getPosition()).center),
  });
  sheet(edit);
}
const SAVED = 'Favorite saved on this device.';

export function addFavorite(): void {
  open({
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
  });
}
export function changeFavorite(favorite: Favorite): void {
  const { name, kind, coord, place } = favorite;
  open({
    title: 'Edit favorite',
    name,
    kind: kind ?? 'place',
    coord,
    place,
    save: (...[name, kind, coord, place]) =>
      favorites.change(favorite, name, kind, coord, place),
    // Its row shows the change, with a notice showing left as it is.
    saved: () => say(SAVED),
  });
}
