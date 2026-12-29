import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import naviUrl from '../brand/navi.webp?url';
import { optionalById } from '../dom';
import { coordText, FAVORITE_ICONS } from '../favorite-dialog';
import { t } from '../i18n';
import { compactLayout } from '../panel';
import { tabKeys } from '../route-tabs';
import type { Favorite, Refusal, SavedRoute } from '../saved-routes';
import { say } from '../snackbar';
import { checkedLine, refusalWords } from '../sync-words';
import { distanceLabel } from '../units';
import type { KeptStore, KeptView } from '../session/kept-store';
import { useArea } from './areas';
import {
  addFavorite,
  changeFavorite,
  returnToFavorite,
} from './favorite-sheet';
import { Icon, IconButton } from './Icon';
import { LibraryRow } from './LibraryRow';
import { locale } from './locale';
import { RouteSketch } from './RouteSketch';
import {
  activity,
  clearMap,
  device,
  favorites,
  library,
  map,
  panel,
  planner,
} from './sessions';
import { useKeptFocus } from './use-kept-focus';
import { useStore } from './use-store';

/** What the area is for, with nothing saved. */
function Empty() {
  return (
    <div className="library-empty">
      <img
        className="library-empty-art"
        src={naviUrl}
        width={288}
        height={362}
        alt=""
        loading="lazy"
      />
      <p className="library-empty-title">{t('No saved routes')}</p>
      <p className="hint">
        {t('Save a route to find and open it again here.')}
      </p>
    </div>
  );
}

/** Asks before a saved route replaces work kept nowhere else. */
function ReplaceDialog({
  sheet,
  open,
}: {
  sheet: RefObject<HTMLDialogElement | null>;
  open: () => void;
}) {
  return (
    <dialog
      ref={sheet}
      id="replace-dialog"
      className="nav-notice replace-dialog"
      aria-labelledby="replace-title"
      aria-describedby="replace-text"
      tabIndex={-1}
      onClose={({ currentTarget }) => {
        if (currentTarget.returnValue === 'open') open();
      }}
    >
      <form id="replace-form" method="dialog">
        <h2 id="replace-title">{t('Open another route?')}</h2>
        <p id="replace-text">
          {t(
            'The route you are editing is not saved. Opening this one replaces it; Undo brings it back.',
          )}
        </p>
        <div className="replace-actions">
          <button id="replace-confirm" className="primary" value="open">
            {t('Open route')}
          </button>
          <button id="replace-cancel" value="cancel">
            {t('Cancel')}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/** What a list says, with Undo for a deletion. */
function Message({
  id,
  list,
  tab,
}: {
  id: string;
  list: KeptStore<KeptView>;
  /** The list's tab, which takes the focus of an Undo that leaves. */
  tab: string;
}) {
  const { text, error, undo } = useStore(list, (view) => view.message);
  const line = useRef<HTMLParagraphElement>(null);
  useKeptFocus(line, tab);
  return (
    <p
      ref={line}
      id={id}
      className={`hint ${error ? 'error' : ''}`}
      role="status"
    >
      {t(text)}
      {undo ? (
        <button type="button" className="ghost" onClick={undo}>
          {t('Undo')}
        </button>
      ) : null}
    </p>
  );
}
/** Holds the place of a list until it is first read. */
function Loading({ id, list }: { id: string; list: KeptStore<KeptView> }) {
  const reading = useStore(list, (view) => view.wasRead === undefined);
  return (
    <div id={id} className="skeleton" aria-hidden="true" hidden={!reading}>
      <span />
      <span />
      <span />
    </div>
  );
}

/** When this page opened: what the account answered before is of another. */
const pageStart = new Date().toISOString();
/** What the account holds of a route it did not take, and why it did not. */
function Refused({ refusal }: { refusal: Refusal }) {
  const { copy, why } = refusalWords(refusal);
  return (
    <>
      {refusal.at < pageStart ? (
        <p className="library-sync-checked">{t(checkedLine(refusal.at))}</p>
      ) : null}
      <p>
        <span>{t(copy)}</span> <span>{t(why)}</span>.
      </p>
    </>
  );
}

function Routes() {
  const { show } = useArea();
  const rows = useStore(library, (view) => view.rows);
  const refusals = useStore(library, (view) => view.refusals);
  const units = useStore(device, (view) => view.distance);
  const locked = useStore(planner, (view) => view.locked);
  const question = useRef<HTMLDialogElement>(null);
  const wanted = useRef<SavedRoute | undefined>(undefined);
  const list = useRef<HTMLDivElement>(null);
  useKeptFocus(list, 'saved-tab-routes');
  const open = (record: SavedRoute) => {
    if (!library.open(record)) return;
    // Plan shows it, from its title.
    show('plan', { restore: false });
    say('Saved route opened.');
  };
  const choose = (id: string) => {
    const record = library.saved(id);
    // An open activity leaves the planned route as it is.
    if (!record || activity.open) return;
    if (!library.unsavedWork) {
      open(record);
      return;
    }
    wanted.current = record;
    const sheet = question.current!;
    sheet.returnValue = '';
    sheet.showModal();
    // The sheet itself, so its title and words are read first.
    sheet.focus();
  };
  return (
    <>
      <Message id="library-status" list={library} tab="saved-tab-routes" />
      <Loading id="saved-loading" list={library} />
      <div ref={list} id="saved-list">
        {rows?.length === 0 ? <Empty /> : null}
        {rows?.map(({ id, name, distance, version }) => {
          const refusal = refusals.get(id);
          return (
            <LibraryRow
              key={id}
              id={id}
              mark={<RouteSketch key={version} id={id} />}
              name={name}
              detail={distanceLabel(distance, units, locale())}
              label={t(`Open saved route: ${name}`)}
              open={() => choose(id)}
              disabled={locked}
              warning={refusal ? <Refused refusal={refusal} /> : undefined}
              actions={[
                {
                  icon: 'trash',
                  label: `Delete saved route: ${name}`,
                  run: () => void library.remove(id),
                },
              ]}
            />
          );
        })}
      </div>
      <ReplaceDialog
        sheet={question}
        open={() => {
          if (wanted.current) open(wanted.current);
          wanted.current = undefined;
        }}
      />
    </>
  );
}

function Places() {
  const { show } = useArea();
  const all = useStore(favorites, (view) => view.all);
  const wasRead = useStore(favorites, (view) => view.wasRead);
  const list = useRef<HTMLDivElement>(null);
  useKeptFocus(list, 'saved-tab-places');
  /** On the map, in Plan: no point changes. */
  const find = ({ coord }: Favorite) => {
    const covered = panel.size !== 'closed' && compactLayout();
    show('plan', covered ? { focus: 'panel-toggle' } : {});
    clearMap();
    map.panTo(coord);
  };
  return (
    <>
      <Message id="favorite-status" list={favorites} tab="saved-tab-places" />
      <Loading id="favorites-loading" list={favorites} />
      <div ref={list} id="favorite-list">
        {wasRead && !all.length ? (
          <p className="hint">{t('No favorites. Add one here.')}</p>
        ) : null}
        {all.map((favorite) => {
          const { id, name, kind, place, coord } = favorite;
          return (
            <LibraryRow
              key={id}
              id={id}
              mark={
                <Icon
                  name={FAVORITE_ICONS[kind ?? 'place']}
                  className="library-icon"
                />
              }
              name={name}
              detail={place ?? coordText(coord)}
              label={`${t('Show on map')}: ${name}`}
              open={() => find(favorite)}
              actions={[
                {
                  icon: 'edit',
                  label: `Edit favorite: ${name}`,
                  run: () => changeFavorite(favorite, show),
                },
                {
                  icon: 'trash',
                  label: `Delete favorite: ${name}`,
                  run: () => void favorites.remove(id),
                },
              ]}
            />
          );
        })}
      </div>
      <IconButton
        id="add-favorite"
        icon="plus"
        label="Add favorite"
        onClick={() => addFavorite(show)}
      />
    </>
  );
}

const LISTS = [
  { name: 'routes', label: 'Routes', List: Routes },
  { name: 'places', label: 'Favorite places', List: Places },
] as const;
type ListName = (typeof LISTS)[number]['name'];
const names = LISTS.map(({ name }) => name);

/** Saved: the routes and the places kept on this device, one at a time. */
export function SavedArea() {
  const { area } = useArea();
  useLayoutEffect(() => {
    const dialog = optionalById<HTMLDialogElement>('favorite-dialog');
    if (area === 'saved') returnToFavorite();
    else if (dialog?.open) dialog.close();
  }, [area]);
  const tabs = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState<ListName>('routes');
  const current = useRef(chosen);
  useLayoutEffect(() => {
    current.current = chosen;
  }, [chosen]);
  useEffect(
    () =>
      tabKeys(
        tabs.current!,
        () => names,
        () => current.current,
        (name) => {
          setChosen(name);
          document.getElementById(`saved-tab-${name}`)!.focus();
        },
      ),
    [],
  );
  return (
    <>
      <div
        ref={tabs}
        id="saved-tabs"
        className="area-tabs"
        role="tablist"
        aria-label={t('Saved')}
      >
        {LISTS.map(({ name, label }) => (
          <button
            key={name}
            id={`saved-tab-${name}`}
            type="button"
            role="tab"
            aria-selected={name === chosen}
            aria-controls={`saved-${name}-panel`}
            tabIndex={name === chosen ? 0 : -1}
            onClick={() => setChosen(name)}
          >
            {t(label)}
          </button>
        ))}
      </div>
      {LISTS.map(({ name, List }) => (
        <div
          key={name}
          id={`saved-${name}-panel`}
          className="saved-panel"
          role="tabpanel"
          aria-labelledby={`saved-tab-${name}`}
          hidden={name !== chosen}
        >
          <List />
        </div>
      ))}
    </>
  );
}
