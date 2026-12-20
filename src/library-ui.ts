import { focusQuietly } from './focus-ring';
import { byId as $, text } from './dom';
import {
  type Coord,
  type Point,
  type Route,
  type State,
  encodeState,
  meters,
} from './core';
import { FAVORITE_ICONS, coordText, favoriteDialog } from './favorite-dialog';
import {
  type Favorite,
  type SavedRoute,
  deleteFavorite,
  deleteSavedRoute,
  editFavorite,
  exportLibraryBackup,
  importLibraryBackup,
  libraryChanges,
  libraryKey,
  listFavorites,
  listSavedRoutes,
  parseLibraryBackup,
  restoreFavorite,
  restoreSavedRoute,
  ROUTE_NAME_TAKEN,
  saveFavorite,
  saveNamedRoute,
  syncAccount,
  type Refusal,
} from './saved-routes';
import { checkedLine, refusalWords } from './sync-words';
import { JSON_TYPES, canShareFiles, exportFile } from './share-file';
import { notify } from './snackbar';
import { type IconName, icon, iconControl } from './icons';
import type { PlannerMap } from './planner-map';
import { compactLayout } from './panel';
import { showArea } from './app-areas';
import { tabKeys } from './route-tabs';
import { distanceLabel } from './units';
import { distanceUnits } from './unit-preferences';
import { getPosition, gpsPoint, positionView } from './location';
import { searchAddress } from './search';
import { t } from './i18n';
import naviUrl from './brand/navi.webp?url';

/**
 * Saved routes and Favorite places (#52), kept on this device, with Save
 * route and the backup in Settings. The route on screen and its editor stay
 * in `src/main.ts`, reached through `deps`.
 */

export function setupLibrary(deps: {
  state: () => State;
  /** The route on screen, or null while one is being calculated. */
  route: () => Route | null;
  /** A point's field holds text not yet resolved to a place. */
  pending: () => boolean;
  locked: () => boolean;
  editBlocked: () => boolean;
  /** Returns what takes the status back to Route ready (main.ts). */
  status: (message: string, error?: boolean) => () => void;
  /** Opens a saved route on screen; false when editing is blocked. */
  open: (record: SavedRoute) => boolean;
  pointValue: (point: Point) => string;
  /** The route takes this name, as the Route name field gives it. */
  rename: (name: string) => void;
  /** The undo history's current step (`UndoHistory.mark`). */
  undoMark: () => object;
  map: PlannerMap;
  photonUrl: () => string;
  /** Exports share first on this device (`sharesFirst`). */
  shareExports: boolean;
}) {
  let savedEntries: SavedRoute[] = [];
  let libraryRevision = 0;
  let savingRoute = false;
  function updateSaveButton() {
    $('share-file').hidden = deps.shareExports || !canShareFiles();
    $<HTMLButtonElement>('share-file').disabled =
      !deps.route() || deps.pending();
    // The name is asked in the save sheet (#301).
    $<HTMLButtonElement>('save-route').disabled =
      savingRoute || !deps.route() || deps.pending();
  }
  /** The saved route with this name, which saving replaces. */
  const savedAs = (name: string) =>
    savedEntries.find((r) => r.key === libraryKey(name));
  /**
   * The saved route last opened or saved, with the undo step it was on:
   * page memory only, forgotten for a route from elsewhere (import, link,
   * JSON) and when undo goes back past that step.
   */
  let opened: { id: string; mark: object } | null = null;
  /** What was open on the steps undone, until they are redone. */
  const undone = new WeakMap<object, { id: string; mark: object }>();
  /**
   * The saved route that the route on screen is: the one opened or saved
   * last while it exists, else the one with its name. Update saved route
   * writes over it, even under a new name.
   */
  function savedOnScreen(): string | undefined {
    if (opened && savedEntries.some((r) => r.id === opened!.id))
      return opened.id;
    const name = deps.state().name;
    return name.trim() ? savedAs(name)?.id : undefined;
  }
  /** Favorite places (#52), kept on this device next to the saved routes. */
  let favoriteEntries: Favorite[] = [];
  const editFavoriteSheet = favoriteDialog({
    base: () => deps.photonUrl(),
    center: () => deps.map.getCenter(),
    search: (query) => searchAddress(query, deps.state().nominatim),
    locate: () =>
      getPosition().then((position) => gpsPoint(positionView(position).center)),
  });
  /** A point this close to a favorite is that favorite (meters). */
  const FAVORITE_HERE = 30;
  const favoriteAt = (coord: Coord) =>
    favoriteEntries.find((f) => meters(f.coord, coord) <= FAVORITE_HERE);
  /**
   * The favorites a point's menu lists: all of them while the field shows the
   * point itself, else those whose name matches what is typed.
   */
  function favoritesFor(typed: string, point: Point): Favorite[] {
    const query = libraryKey(typed);
    if (!query || typed === deps.pointValue(point)) return favoriteEntries;
    return favoriteEntries.filter((f) => f.key.includes(query));
  }
  /** Add favorite, in Favorite places: the same sheet, starting empty. */
  iconControl($('add-favorite'), 'plus', 'Add favorite');
  $('add-favorite').onclick = () =>
    editFavoriteSheet({
      title: 'Add favorite',
      name: '',
      kind: 'place',
      save: (name, kind, where, place) =>
        saveFavorite(name, where, kind, place).then(() => {
          favoriteSaved();
          return refreshFavorites();
        }),
    });
  let favoriteRevision = 0;
  async function refreshFavorites() {
    const version = ++favoriteRevision;
    let rows: Favorite[];
    try {
      rows = await listFavorites();
    } catch {
      if (version === favoriteRevision) readEnded('favorites', false);
      return;
    }
    if (version !== favoriteRevision) return;
    favoriteEntries = rows;
    readEnded('favorites', true);
    const list = $('favorite-list');
    list.replaceChildren();
    if (!favoriteEntries.length)
      list.append(text('p', 'No favorites. Add one here.', 'hint'));
    for (const favorite of favoriteEntries)
      list.append(
        libraryRow({
          icon: FAVORITE_ICONS[favorite.kind ?? 'place'],
          name: favorite.name,
          detail: favorite.place ?? coordText(favorite.coord),
          primary: `${t('Show on map')}: ${favorite.name}`,
          // A tap on the name shows the place on the map, in Plan; it
          // changes no point.
          onPrimary: () => {
            showArea('plan');
            if (!$('route-panel').hidden && compactLayout()) {
              $('panel-toggle').click();
              focusQuietly($('panel-toggle'));
            }
            deps.map.panTo(favorite.coord);
          },
          actions: [
            {
              icon: 'edit',
              label: `Edit favorite: ${favorite.name}`,
              run: () =>
                editFavoriteSheet({
                  title: 'Edit favorite',
                  coord: favorite.coord,
                  place: favorite.place,
                  name: favorite.name,
                  kind: favorite.kind ?? 'place',
                  save: (next, kind, where, place) =>
                    editFavorite(favorite.id, next, kind, where, place).then(
                      async (saved) => {
                        if (!saved) {
                          // Gone meanwhile: the list drops it and the sheet
                          // says why, with no success (#499).
                          await refreshFavorites();
                          throw new Error(
                            'This favorite was deleted in another tab.',
                          );
                        }
                        favoriteSaved();
                        return refreshFavorites();
                      },
                    ),
                }),
            },
            {
              icon: 'trash',
              label: `Delete favorite: ${favorite.name}`,
              run: () =>
                void deleteFavorite(favorite.id)
                  .then((deleted) => {
                    if (deleted)
                      offerUndo(
                        $('favorite-status'),
                        'Favorite deleted.',
                        'Could not access favorites.',
                        () =>
                          restoreFavorite(deleted).then((restored) => {
                            favoriteMessage(
                              restored
                                ? 'Favorite restored.'
                                : 'A favorite with this name already exists.',
                              !restored,
                            );
                            return refreshFavorites();
                          }),
                      );
                    return refreshFavorites();
                  })
                  .catch(() =>
                    favoriteMessage('Could not access favorites.', true),
                  ),
            },
          ],
        }),
      );
    updateBackupButton();
  }
  /**
   * Whether each list's last read went well, undefined until its first one
   * ends, while its place is held (`skeleton`). A failed read keeps the last
   * list read on screen (#453).
   */
  const listRead: Record<'routes' | 'favorites', boolean | undefined> = {
    routes: undefined,
    favorites: undefined,
  };
  /** A backup is made only from both lists as just read without error. */
  const READ_FAILED = 'Could not read all data. No backup was saved.';
  const READ_AGAIN = 'All data was read. Tap Save backup again.';
  function readEnded(list: 'routes' | 'favorites', ok: boolean) {
    const say = list === 'routes' ? libraryMessage : favoriteMessage;
    $(list === 'routes' ? 'saved-loading' : 'favorites-loading').hidden = true;
    if (!ok) {
      say(
        list === 'routes'
          ? 'Local route storage is unavailable in this browser.'
          : 'Could not access favorites.',
        true,
      );
    } else if (listRead[list] === false) say('');
    listRead[list] = ok;
    updateBackupButton();
  }
  let readFailedShown = false;
  /**
   * The backup holds saved routes and favorites: enabled when either exists
   * and both were read, or when a read failed, to read them again; that
   * failure shows beside it at once, with no tap.
   */
  function updateBackupButton() {
    const failed = listRead.routes === false || listRead.favorites === false;
    const pending =
      listRead.routes === undefined || listRead.favorites === undefined;
    $<HTMLButtonElement>('backup-routes').disabled =
      !failed && (pending || (!savedEntries.length && !favoriteEntries.length));
    if (failed) backupMessage(READ_FAILED, true);
    else if (readFailedShown) backupMessage('');
    readFailedShown = failed;
  }
  // A saved route's controls may be replaced while its storage is read again.
  type SavedControl = 'open' | 'warning' | 'delete';
  const savedControls = new WeakMap<
    Element,
    { id: string; action: SavedControl }
  >();
  const controlOf = (button: HTMLButtonElement): SavedControl =>
    button.classList.contains('library-open')
      ? 'open'
      : button.classList.contains('library-sync')
        ? 'warning'
        : 'delete';
  /** The saved routes whose sync warning is open, in page memory, so a new
   * read of the list keeps it open. */
  const openWarnings = new Set<string>();
  /** When this page started: a refusal answered before it is from an
   * earlier check, and the warning says when. */
  const pageStart = new Date().toISOString();
  /** A route's state as a link holds it, without the language. */
  function routeKey(state: State) {
    const route = { ...state };
    delete route.language;
    return encodeState(route);
  }
  /**
   * Whether the route on screen holds work kept nowhere else: points set,
   * and neither the saved route last opened or saved as it was then (an edit
   * since, even undone and redone, moves the undo step) nor the same as a
   * saved route (one opened from its link); or text typed in a point's
   * field. A saved route opened and left as it was holds none.
   */
  function unsavedWork(): boolean {
    if (deps.pending()) return true;
    const state = deps.state();
    if (!state.points.some((point) => point.coord)) return false;
    if (
      opened &&
      opened.mark === deps.undoMark() &&
      savedEntries.some((r) => r.id === opened!.id)
    )
      return false;
    const key = routeKey(state);
    return !savedEntries.some((r) => routeKey(r.state) === key);
  }
  /** Asks before another route replaces unsaved work: true to open it. */
  function confirmReplace(): Promise<boolean> {
    const sheet = $<HTMLDialogElement>('replace-dialog');
    return new Promise((resolve) => {
      sheet.returnValue = '';
      sheet.addEventListener(
        'close',
        () => resolve(sheet.returnValue === 'open'),
        { once: true },
      );
      sheet.showModal();
      // The sheet itself, so its title and words are read first.
      sheet.focus();
    });
  }
  async function openSaved(record: SavedRoute) {
    if (deps.editBlocked()) {
      // Said in Plan's status, and here beside the list.
      if (deps.locked())
        libraryMessage('Route locked. Unlock editing to change it.', true);
      return;
    }
    // Cancel leaves everything as it was, the focus back on the route.
    if (unsavedWork() && !(await confirmReplace())) return;
    // Plan shows it, from its title.
    if (deps.open(record)) showArea('plan', { restore: false });
  }
  async function refreshSavedRoutes() {
    const version = ++libraryRevision;
    let rows: SavedRoute[];
    let refused: Map<string, Refusal>;
    try {
      const [listed, known] = await Promise.all([
        listSavedRoutes(),
        syncAccount().catch(() => undefined),
      ]);
      rows = listed;
      // Only while a sign-in is current, and for the version refused: an
      // edit since then waits for the account's answer to it.
      refused = new Map(
        known?.active
          ? (known.refused ?? []).flatMap((entry) =>
              entry.kind === 'route' ? [[entry.id, entry] as const] : [],
            )
          : [],
      );
    } catch {
      if (version === libraryRevision) readEnded('routes', false);
      return;
    }
    if (version !== libraryRevision) return;
    readEnded('routes', true);
    savedEntries = rows;
    const list = $('saved-list');
    // Only follow focus if it is still in a row when the read finishes.
    const focus =
      document.activeElement && savedControls.get(document.activeElement);
    let target: HTMLButtonElement | undefined;
    list.replaceChildren();
    // Only a list read without error and holding nothing is empty.
    if (!rows.length) list.append(emptySavedRoutes());
    const locale = deps.state().language === 'pt' ? 'pt-BR' : 'en';
    for (const record of rows) {
      const remove = () =>
        void deleteSavedRoute(record.id)
          .then((deleted) => {
            // The route on screen is no longer saved.
            if (deleted)
              offerUndo(
                $('library-status'),
                'Saved route deleted.',
                'Could not access saved routes.',
                () =>
                  restoreSavedRoute(deleted).then((restored) => {
                    libraryMessage(
                      restored ? 'Saved route restored.' : ROUTE_NAME_TAKEN,
                      !restored,
                    );
                    return refreshSavedRoutes();
                  }),
              );
            return refreshSavedRoutes();
          })
          .catch(() => libraryMessage('Could not access saved routes.', true));
      const refusal = refused.get(record.id);
      const warning =
        refusal?.changedAt === record.changedAt
          ? syncWarning(record, refusal)
          : undefined;
      const row = libraryRow({
        icon: 'route',
        name: record.name,
        // The list shows the distance only; the date stays in the entry
        // and sorts it.
        detail: distanceLabel(record.route.distance, distanceUnits(), locale),
        primary: `Open saved route: ${record.name}`,
        onPrimary: () => void openSaved(record),
        ...(warning ? { warning } : {}),
        // Its files come from Export once it is open.
        actions: [
          {
            icon: 'trash',
            label: `Delete saved route: ${record.name}`,
            run: remove,
          },
        ],
      });
      const button = row.querySelector<HTMLButtonElement>('.library-open')!;
      button.disabled = deps.locked();
      const controls = [...row.querySelectorAll<HTMLButtonElement>('button')];
      for (const control of controls)
        savedControls.set(control, {
          id: record.id,
          action: controlOf(control),
        });
      // A warning gone since keeps the focus in its row, on its name.
      if (focus?.id === record.id)
        target =
          controls.find((control) => controlOf(control) === focus.action) ??
          button;
      list.append(row);
      if (warning) list.append(warning.detail);
    }
    // A warning that went away is no longer kept open.
    for (const id of openWarnings)
      if (!list.querySelector(`[aria-controls="sync-detail-${id}"]`))
        openWarnings.delete(id);
    if (focus) {
      const restore =
        target && !target.disabled && target.getClientRects().length
          ? target
          : $('saved-tab-routes');
      focusQuietly(restore);
    }
    updateBackupButton();
    updateSaveButton();
  }
  /**
   * A saved route's sync warning: its detail, below the route's card and
   * shown only by the warning's button, says what the account holds of the
   * route, as far as the server said, and why it was refused; one kept from
   * an earlier page says when the account answered.
   */
  function syncWarning(
    record: SavedRoute,
    refusal: Refusal,
  ): { label: string; detail: HTMLElement } {
    const detail = document.createElement('div');
    detail.id = `sync-detail-${record.id}`;
    detail.className = 'library-sync-detail';
    detail.hidden = !openWarnings.has(record.id);
    const { copy, why } = refusalWords(refusal);
    if (refusal.at < pageStart)
      detail.append(text('p', checkedLine(refusal.at), 'library-sync-checked'));
    const words = document.createElement('p');
    words.append(text('span', copy), ' ', text('span', why), '.');
    detail.append(words);
    return { label: `Sync warning: ${record.name}`, detail };
  }
  /** Saved routes with none saved: Navi (decorative) and what the section is for. */
  function emptySavedRoutes(): HTMLElement {
    const box = document.createElement('div');
    box.className = 'library-empty';
    const art = document.createElement('img');
    art.className = 'library-empty-art';
    art.src = naviUrl;
    art.width = 288;
    art.height = 362;
    art.alt = '';
    art.loading = 'lazy';
    box.append(
      art,
      text('p', 'No saved routes', 'library-empty-title'),
      text('p', 'Save a route to find and open it again here.', 'hint'),
    );
    return box;
  }
  /**
   * Saved on this device: the sheet has closed, so the notice shows over the
   * planner; syncing, with an account, says itself in My account.
   */
  const favoriteSaved = () =>
    notify({
      kind: 'success',
      message: 'Favorite saved on this device.',
      from: $('add-favorite'),
    });
  /** Says how a saved-route action went, in Saved routes. */
  function libraryMessage(message: string, error = false) {
    sectionMessage($('library-status'), message, error);
  }
  /** Says how a favorite action went, in Favorite places (#205). */
  function favoriteMessage(message: string, error = false) {
    sectionMessage($('favorite-status'), message, error);
  }
  const undoTimers = new WeakMap<HTMLElement, number>();
  function sectionMessage(
    element: HTMLElement,
    message: string,
    error = false,
  ) {
    clearTimeout(undoTimers.get(element));
    element.replaceChildren(message);
    element.classList.toggle('error', error);
  }
  /** How long Undo stays after a deletion (ms). */
  const UNDO_TIME = 8000;
  /**
   * A deletion's message with Undo beside it for `UNDO_TIME` (#205); both
   * go together.
   */
  function offerUndo(
    element: HTMLElement,
    message: string,
    failure: string,
    undo: () => Promise<unknown>,
  ) {
    sectionMessage(element, message);
    const button = text('button', 'Undo', 'ghost') as HTMLButtonElement;
    button.type = 'button';
    button.onclick = () => {
      button.disabled = true;
      void undo().catch(() => sectionMessage(element, failure, true));
    };
    element.append(button);
    undoTimers.set(
      element,
      window.setTimeout(() => sectionMessage(element, ''), UNDO_TIME),
    );
  }
  /**
   * One row of Saved routes or Favorite places (#213): an icon, the name and
   * a detail line in the row's main button, then icon actions with full names.
   */
  function libraryRow(row: {
    icon: IconName;
    name: string;
    detail: string;
    primary: string;
    onPrimary: () => void;
    /** A sync warning: its own button between the name and the actions,
     * which shows `detail`, placed by the caller below the row. */
    warning?: { label: string; detail: HTMLElement };
    actions: {
      icon: IconName;
      label: string;
      run: () => void;
    }[];
  }): HTMLElement {
    const element = document.createElement('div');
    element.className = 'library-row';
    const mark = icon(row.icon);
    mark.classList.add('library-icon');
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'library-open';
    open.title = row.name;
    open.setAttribute('aria-label', row.primary);
    open.append(text('strong', row.name), text('small', row.detail));
    open.onclick = row.onPrimary;
    element.append(mark, open);
    const warning = row.warning;
    if (warning) {
      element.classList.add('library-warned');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'library-sync';
      iconControl(button, 'alert', warning.label, true);
      button.setAttribute('aria-controls', warning.detail.id);
      button.setAttribute('aria-expanded', String(!warning.detail.hidden));
      button.onclick = () => {
        const shown = warning.detail.hidden;
        warning.detail.hidden = !shown;
        button.setAttribute('aria-expanded', String(shown));
        const id = warning.detail.id.slice('sync-detail-'.length);
        if (shown) openWarnings.add(id);
        else openWarnings.delete(id);
      };
      element.append(button);
    }
    for (const action of row.actions) {
      const button = document.createElement('button');
      button.type = 'button';
      iconControl(button, action.icon, action.label, true);
      button.onclick = action.run;
      element.append(button);
    }
    return element;
  }
  /**
   * Backup and restore in Settings say how it went beside their buttons; the
   * same message again is left as it is, so a screen reader does not say it
   * twice.
   */
  let backupShown = { message: '', error: false };
  function backupMessage(message: string, error = false) {
    if (backupShown.message === message && backupShown.error === error) return;
    backupShown = { message, error };
    $('backup-status').textContent = message;
    $('backup-status').classList.toggle('error', error);
  }
  // Save route asks for the name in its own sheet (#301), filled with the
  // route's name. A route that is a saved one is updated, renamed when the
  // name changes; another route with the same name as a saved one replaces
  // it, and the sheet says so.
  const saveSheet = $<HTMLDialogElement>('save-dialog'),
    saveName = $<HTMLInputElement>('save-name'),
    saveError = $('save-error'),
    saveConfirm = $('save-confirm');
  /** The saved route the sheet updates, chosen when it opens. */
  let replaces: string | undefined;
  const describeSave = () => {
    saveConfirm.textContent =
      replaces || savedAs(saveName.value.trim())
        ? 'Update saved route'
        : 'Save';
  };
  const saveRefused = (message: string) => {
    saveError.textContent = message;
    saveError.hidden = false;
    saveName.setAttribute('aria-invalid', 'true');
    saveName.focus();
  };
  saveName.oninput = () => {
    saveError.hidden = true;
    saveName.removeAttribute('aria-invalid');
    describeSave();
  };
  $('save-route').onclick = () => {
    if (!deps.route() || deps.pending()) return;
    replaces = savedOnScreen();
    saveName.value = deps.state().name;
    saveError.hidden = true;
    saveName.removeAttribute('aria-invalid');
    describeSave();
    saveSheet.showModal();
    // No field takes the focus on opening, so the phone's keyboard stays
    // down until the name is tapped; Tab goes on from the sheet itself.
    saveSheet.focus();
  };
  $('save-cancel').onclick = () => saveSheet.close();
  // Saves under the sheet's name, over the saved route it updates (see
  // `saveNamedRoute`); a name another saved route has is refused.
  $('save-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = saveName.value.trim();
    if (!name) return saveRefused('Name the route to save it.');
    const named = savedAs(name);
    if (replaces && named && named.id !== replaces)
      return saveRefused(ROUTE_NAME_TAKEN);
    saveSheet.close();
    deps.rename(name);
    saveRoute(replaces);
  });
  // The last save's outcome, taken away by the next one's: a success never
  // shows beside a later failure, nor a failure after a later success.
  let saveOutcome = () => {};
  function saveRoute(target: string | undefined) {
    if (!deps.route() || !deps.state().name.trim() || deps.pending()) return;
    const snapshot = structuredClone(deps.state());
    const route = structuredClone(deps.route()!);
    const mark = deps.undoMark();
    savingRoute = true;
    updateSaveButton();
    void saveNamedRoute(snapshot, route, target)
      .then((record) => {
        opened = { id: record.id, mark };
        saveOutcome();
        saveOutcome = notify({
          kind: 'success',
          message: 'Route saved on this device.',
          from: $('save-route'),
        });
        return refreshSavedRoutes();
      })
      .catch((error: unknown) => {
        saveOutcome();
        saveOutcome = deps.status(
          (error as Error).message === ROUTE_NAME_TAKEN
            ? ROUTE_NAME_TAKEN
            : 'Could not save locally. Download the GPX to keep it.',
          true,
        );
      })
      .finally(() => {
        savingRoute = false;
        updateSaveButton();
      });
  }
  // One name for one intention: a share sheet first where the device
  // offers one (iPhone), a download elsewhere.
  $('backup-routes').prepend(icon('download'));
  $('restore-label').before(icon('upload'));
  const backupButton = $<HTMLButtonElement>('backup-routes');
  /** Takes away a refused backup's notice once the next tap saves one. */
  let backupRefused = () => {};
  backupButton.onclick = () => {
    // A list not read, or not read again since it failed: nothing is saved
    // from what shows (#453); the snackbar says so, and both lists are read
    // again, so that once they are, the next tap saves. Otherwise the file
    // is made at once, so the share sheet keeps the tap.
    if (listRead.routes !== true || listRead.favorites !== true) {
      backupMessage(READ_FAILED, true);
      backupRefused = notify({
        kind: 'error',
        message: 'Backup not saved',
        from: backupButton,
      });
      void Promise.all([refreshSavedRoutes(), refreshFavorites()]).then(() => {
        if (listRead.routes === true && listRead.favorites === true)
          backupMessage(READ_AGAIN);
      });
      return;
    }
    if (!savedEntries.length && !favoriteEntries.length) return;
    backupRefused();
    if (backupShown.message === READ_AGAIN) backupMessage('');
    void exportFile(
      exportLibraryBackup({ routes: savedEntries, favorites: favoriteEntries }),
      `nautavo-backup-${new Date().toISOString().slice(0, 10)}.json`,
      {
        share: deps.shareExports,
        types: JSON_TYPES,
        downloadType: 'application/json',
      },
    );
  };
  $<HTMLInputElement>('restore-routes').onchange = () => {
    const input = $<HTMLInputElement>('restore-routes');
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 50_000_000) {
      backupMessage('Choose a backup smaller than 50 MB.', true);
      input.value = '';
      return;
    }
    void file
      .text()
      .then((data) => importLibraryBackup(parseLibraryBackup(data)))
      .then(async (count) => {
        // With a sign-in, what was added meets the account's copies at the
        // next sync, and their later changes win (#441).
        const synced =
          count.routes + count.favorites > 0 &&
          (await syncAccount().catch(() => undefined))?.active === true;
        backupMessage(
          `${count.routes === 1 ? 'Imported 1 route' : `Imported ${count.routes} routes`}${count.favorites ? (count.favorites === 1 ? ' and 1 favorite' : ` and ${count.favorites} favorites`) : ''}. Existing names were kept.${synced ? ' Newer changes on your account, deletions included, prevail.' : ''}`,
        );
        return Promise.all([refreshSavedRoutes(), refreshFavorites()]);
      })
      .catch(() => backupMessage('Could not import this route backup.', true))
      .finally(() => {
        input.value = '';
      });
  };

  // Changes from the account (src/sync.ts) show in both lists, and what it
  // answered of the routes sent from here in Saved routes.
  setupSavedArea();
  libraryChanges.addEventListener('synced', () => {
    void refreshSavedRoutes();
    void refreshFavorites();
  });
  libraryChanges.addEventListener('account', () => void refreshSavedRoutes());
  return {
    refreshSavedRoutes,
    refreshFavorites,
    favoritesFor,
    favoriteAt,
    updateSaveButton,
    /** A saved route was opened on screen, on the undo step `mark`. */
    showSaved(id: string, mark: object) {
      opened = { id, mark };
    },
    /** The route on screen came from elsewhere: no saved route is open. */
    forgetSaved() {
      opened = null;
    },
    /** Undo is about to leave the step `mark`. */
    undoing(mark: object) {
      if (opened?.mark !== mark) return;
      undone.set(mark, opened);
      opened = null;
    },
    /** Redo returned to the step `mark`, and to what was open on it. */
    redone(mark: object) {
      opened = undone.get(mark) ?? opened;
      undone.delete(mark);
    },
    /** The saved route the route on screen is, if any. */
    savedOnScreen,
    /** The open buttons follow the edit lock. */
    syncLock() {
      document
        .querySelectorAll<HTMLButtonElement>('#saved-list .library-open')
        .forEach((button) => (button.disabled = deps.locked()));
    },
  };
}

/**
 * Saved (src/app-areas.ts): Routes and Favorite places, one shown at a time.
 * The tab last chosen stays while the page is open.
 */
function setupSavedArea() {
  const tabs = [
    {
      tab: $('saved-tab-routes'),
      panel: $('saved-routes-panel'),
    },
    {
      tab: $('saved-tab-places'),
      panel: $('saved-places-panel'),
    },
  ];
  type Tab = (typeof tabs)[number];
  let selected = tabs[0];
  function select(chosen: Tab, focus = false) {
    selected = chosen;
    for (const entry of tabs) {
      const on = entry === chosen;
      entry.tab.setAttribute('aria-selected', String(on));
      entry.tab.tabIndex = on ? 0 : -1;
      entry.panel.hidden = !on;
    }
    if (focus) chosen.tab.focus();
  }
  for (const entry of tabs) entry.tab.onclick = () => select(entry);
  tabKeys(
    $('saved-tabs'),
    () => tabs,
    () => selected,
    (entry) => select(entry, true),
  );
}
