import { favoriteDialog, type FavoriteEdit } from '../../src/favorite-dialog';
import { getPosition, gpsPoint, positionView } from '../../src/location';
import type { Favorite } from '../../src/saved-routes';
import { defaultPhotonUrl, searchAddress } from '../../src/search';
import { notify } from '../../src/snackbar';
import { favorites, map, planner } from './sessions';

/** The sheet of src/favorite-dialog.ts, wired the first time it opens. */
let sheet: ReturnType<typeof favoriteDialog> | undefined;
function open(edit: FavoriteEdit): void {
  sheet ??= favoriteDialog({
    base: () => defaultPhotonUrl,
    center: () => map.center(),
    search: (query) => searchAddress(query, planner.current.state.nominatim),
    locate: async () => gpsPoint(positionView(await getPosition()).center),
  });
  sheet(edit);
}
const saved = () =>
  notify({
    kind: 'success',
    message: 'Favorite saved on this device.',
    from: document.getElementById('add-favorite')!,
  });

export function addFavorite(): void {
  open({
    title: 'Add favorite',
    name: '',
    kind: 'place',
    save: (...place) => favorites.add(...place).then(saved),
  });
}
export function changeFavorite({
  id,
  name,
  kind,
  coord,
  place,
}: Favorite): void {
  open({
    title: 'Edit favorite',
    name,
    kind: kind ?? 'place',
    coord,
    place,
    save: (...changed) => favorites.change(id, ...changed).then(saved),
  });
}
