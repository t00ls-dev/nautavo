import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { coordinatesMeant } from '../../places';
import {
  addressAutocomplete,
  type PlaceMenu,
  type SearchAction,
} from '../../autocomplete';
import { meters, parseCoordinates, type Coord } from '../../core';
import { coordText, FAVORITE_ICONS } from '../../favorite-dialog';
import { focusQuietly } from '../../focus-ring';
import { ServerError } from '../../http';
import { t } from '../../i18n';
import { COMPACT, compactLayout } from '../../panel';
import { holdRest } from '../../popup-menu';
import { defaultPhotonUrl, searchAddress, shortName } from '../../search';
import { finishTapAfterKeyboard } from '../../screen-keyboard';
import { notify } from '../../snackbar';
import { distanceUnits } from '../../unit-preferences';
import { stepDistanceLabel } from '../../units';
import { type PointView, roleOf } from '../../session/planner-session';
import { IconButton } from '../Icon';
import { locale } from '../locale';
import { adjustOnMap, chooseOnMap, favorites, map, planner } from '../sessions';
import { useMedia } from '../use-store';
import { openByTap } from './open-by-tap';

/** Where the search's field has no room for all it takes, in words. */
const NARROW = '(max-width: 374px)';
/** Milliseconds typed coordinates rest before they become the point. */
const COORDINATES_REST = 600;
/** What the search says once it has places, which show: it is only heard. */
const FOUND = 'Choose a place.';
const SEARCHING = 'Searching…';
/** A placeholder of no width: the hint of the search is text of its own, which
 * the caret of its empty field never follows. */
const NO_WIDTH = '\u200b';
const NOTHING_SAID = { text: '', error: false };
/** Why a search came to nothing, `otherwise` when the reason is not known. */
const failure = (error: unknown, otherwise: string): string =>
  !navigator.onLine
    ? 'You are offline. The search needs a connection.'
    : error instanceof ServerError && error.status === 429
      ? 'The search is busy. Wait a moment and try again.'
      : otherwise;

/** The distance of a place from the set point nearest in the route, if any. */
function distanceFrom(index: number, coord: Coord): string | null {
  const { points } = planner.snapshot();
  const near = [
    ...points.slice(0, index).reverse(),
    ...points.slice(index + 1),
  ];
  const from = near.find((point) => point.coord && !point.typed)?.coord;
  return from
    ? stepDistanceLabel(meters(from, coord), distanceUnits(), locale())
    : null;
}
/** The favorite places a field offers for its `text`: those it names, or all
 * of them while it shows the point itself. */
function favoriteChoices(
  index: number,
  text: string,
  choose: (coord: Coord, name: string) => void,
): SearchAction[] {
  const { value, typed, coord: chosen } = planner.snapshot().points[index];
  const here = chosen && favorites.at(chosen);
  return favorites
    .matching(!typed && text === value ? '' : text)
    .map(({ name, coord, place, kind = 'place' }, n) => ({
      look: 'saved',
      heading: n ? undefined : 'Favorites',
      label: name,
      note: place ?? coordText(coord),
      icon: FAVORITE_ICONS[kind],
      detail:
        here?.name === name
          ? t('This point')
          : (distanceFrom(index, coord) ?? undefined),
      run: () => choose(coord, name),
    }));
}

/**
 * Closes the search of a phone as the system asks, which is the Back of an
 * Android phone where its browser says so (CloseWatcher): no step of the
 * history is spent on it.
 */
function closedBySystem(close: () => void): () => void {
  const { CloseWatcher } = window as {
    CloseWatcher?: new () => EventTarget & { destroy(): void };
  };
  if (!CloseWatcher) return () => undefined;
  const watcher = new CloseWatcher();
  watcher.addEventListener('close', close);
  return () => watcher.destroy();
}

const menus = new Set<() => void>();
/** Closes the menu of whatever field shows one. */
export const closeMenus = () => menus.forEach((close) => close());

/**
 * One point of the route: its number, its field and what the search finds. On
 * phones the row with its field in use is the whole screen, the search; the
 * field is the same one, so the keyboard its tap brought up stays.
 */
export function PointField({
  point,
  index,
  last,
  selected,
  locked,
  canSearch,
}: {
  point: PointView;
  index: number;
  last: number;
  selected: boolean;
  locked: boolean;
  canSearch: boolean;
}) {
  const row = useRef<HTMLLIElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const close = useRef<PlaceMenu | null>(null);
  /** Whether this row is the search screen of a phone. */
  const [searchOpen, setSearching] = useState(false);
  if (searchOpen && !canSearch) setSearching(false);
  const searching = searchOpen && canSearch;
  /** What the search says of itself, beside its places. */
  const [message, setMessage] = useState(NOTHING_SAID);
  /** The last address search: a later one, or leaving, makes it past. */
  const asking = useRef(0);
  /** Whether its answer is awaited: its places show though the field was left
   * meanwhile, as on a computer a click elsewhere does. */
  const awaited = useRef(false);
  /** What the search last said in Plan's own status. */
  const told = useRef('');
  /** Whether the places listed are those of the rest of the world. */
  const elsewhere = useRef(false);
  /** Whether they came from an address search, not as suggestions. */
  const entered = useRef(false);
  /** The text Enter could not take, marked while the field shows it. */
  const [refused, setRefused] = useState<string | null>(null);
  const narrow = useMedia(NARROW);
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Whether what was typed rested and became the point, its field in use. */
  const rested = useRef(false);
  const { key } = point;

  const tell = (text: string, error = false) => {
    planner.say(text, error);
    told.current = text;
    setMessage({ text, error });
  };
  /** The search is over: its answer is dropped, and nothing says it goes on. */
  const past = () => {
    asking.current++;
    awaited.current = false;
    setMessage(NOTHING_SAID);
    if ([SEARCHING, FOUND].includes(told.current))
      planner.takeBack(told.current);
    told.current = '';
  };
  /** Whether another point's field is in use, which places here would push. */
  const leftForAnother = () => {
    const form = document.activeElement?.closest('.point-location-form');
    return !!form && !row.current!.contains(form);
  };
  const search = () => {
    const opens = canSearch && !locked && compactLayout();
    if (opens) setSearching(true);
    return opens;
  };
  /** Closes the search, leaving the focus on its point. */
  const leave = () => {
    if (!searching) return;
    flushSync(() => setSearching(false));
    close.current?.();
    focusQuietly(row.current!.querySelector<HTMLElement>('.point-number')!);
  };
  const choose = (coord: Coord, name: string) => {
    planner.place(index, coord, name);
    map.panTo(coord);
  };
  const locate = async () => {
    const { at, error } = await planner.locate(key);
    if (at) map.panTo(at);
    if (error)
      notify({
        kind: 'error',
        message: error,
        from: input.current ?? undefined,
      });
  };
  const type = (text: string) => {
    elsewhere.current = false;
    asking.current++;
    awaited.current = false;
    told.current = '';
    setMessage(NOTHING_SAID);
    planner.type(index, text);
    clearTimeout(resting.current);
    rested.current = false;
    if (parseCoordinates(text))
      resting.current = setTimeout(() => {
        rested.current =
          planner.typeCoordinates(latest.current.index) &&
          document.activeElement === input.current;
      }, COORDINATES_REST);
  };
  // What the field's place in the route changes in what follows.
  const now = {
    key,
    canSearch,
    index,
    choose,
    type,
    locate,
    tell,
    past,
    leave,
    find,
    search,
    searching,
  };
  const latest = useRef(now);
  useLayoutEffect(() => {
    latest.current = now;
  });
  // The rest of the page is out of reach meanwhile, and given back before an
  // area comes over it, which has its own say of that (src/app/plan/Beneath.tsx).
  useLayoutEffect(() => {
    if (!searching) return;
    const giveBack = holdRest([row.current!]);
    const left = () => latest.current.leave();
    // Escape with the focus out of the row, which has its own (below); over
    // the search, a dialog's is the dialog's.
    const escaped = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        event.isComposing ||
        row.current!.contains(event.target as Node) ||
        document.querySelector('dialog[open]')
      )
        return;
      event.preventDefault();
      left();
    };
    addEventListener('keydown', escaped);
    const wide = matchMedia(COMPACT);
    const widened = () => setSearching(false);
    const unwatch = closedBySystem(left);
    // The keyboard may be put down first, with the field still in focus.
    finishTapAfterKeyboard(row.current!.querySelector('.point-back')!);
    addEventListener('popstate', left, true);
    wide.addEventListener('change', widened);
    return () => {
      giveBack();
      unwatch();
      removeEventListener('keydown', escaped);
      removeEventListener('popstate', left, true);
      wide.removeEventListener('change', widened);
    };
  }, [searching]);
  useLayoutEffect(() => {
    if (!canSearch) close.current?.();
  }, [canSearch]);
  useLayoutEffect(
    () => openByTap(input.current!, () => latest.current.search()),
    [],
  );
  // The menu is src/autocomplete.ts's, in a list React leaves empty. It listens
  // to the field for as long as that exists.
  useLayoutEffect(() => {
    const field = input.current!;
    const onMap = () => {
      latest.current.leave();
      chooseOnMap(latest.current.index);
    };
    close.current ??= addressAutocomplete(field, list.current!, {
      base: () => defaultPhotonUrl,
      center: () => map.center(),
      valid: () => field.isConnected,
      choose: ({ lat, lon, display_name, approximate }) => {
        const coord = parseCoordinates(`${lat},${lon}`);
        const name = entered.current
          ? shortName(display_name)
          : display_name.slice(0, 240);
        latest.current.leave();
        if (!coord) planner.say('Search returned invalid coordinates.', true);
        else if (approximate) {
          const { key: pickedKey } = latest.current;
          adjustOnMap(coord, (chosen) => {
            const { points } = planner.snapshot();
            const at = points.findIndex((p) => p.key === pickedKey);
            // Moved, it is no longer the place found: its coordinates show.
            if (chosen && at >= 0)
              planner.place(
                at,
                chosen,
                chosen === coord ? name : roleOf(at, points.length),
              );
            if (row.current)
              focusQuietly(
                row.current.querySelector<HTMLElement>('.point-number')!,
              );
          });
        } else latest.current.choose(coord, name);
      },
      pending: () => {
        entered.current = false;
        latest.current.tell(SEARCHING);
      },
      completed: (count) =>
        latest.current.tell(
          count
            ? FOUND
            : 'No suggestions found. Press Enter to search addresses.',
        ),
      failed: () =>
        latest.current.tell(
          failure(
            null,
            'Suggestions unavailable. Press Enter to search addresses.',
          ),
        ),
      closed: () => latest.current.past(),
      kept: () =>
        latest.current.searching || (awaited.current && !leftForAnother()),
      actions: () => {
        const typed = parseCoordinates(field.value);
        // React hears of what was typed after this menu does.
        const point = planner.snapshot().points[latest.current.index];
        const unset = point.typed || field.value !== point.value;
        return [
          {
            label: 'My location',
            icon: 'locate',
            run: () => {
              latest.current.leave();
              void latest.current.locate();
            },
          },
          { label: 'Choose on map', icon: 'map', run: onMap },
          ...(typed && unset
            ? [
                {
                  label: field.value.trim(),
                  note: t('Coordinates'),
                  icon: 'pin',
                  look: 'saved',
                  run: () => {
                    latest.current.leave();
                    planner.typeCoordinates(latest.current.index);
                    map.panTo(typed);
                  },
                } satisfies SearchAction,
              ]
            : []),
          ...favoriteChoices(
            latest.current.index,
            field.value,
            (coord, name) => {
              latest.current.leave();
              latest.current.choose(coord, name);
            },
          ),
        ];
      },
      after: () => [
        {
          label: t('Choose on map'),
          note: t('Mark the exact spot'),
          icon: 'map',
          run: onMap,
        },
        ...(elsewhere.current
          ? []
          : [
              {
                label: 'Search in another region',
                look: 'again',
                run: () => void latest.current.find(true),
              } satisfies SearchAction,
            ]),
      ],
      distance: (coord) => distanceFrom(latest.current.index, coord),
    });
    const shut = close.current;
    menus.add(shut);
    return () => {
      menus.delete(shut);
      clearTimeout(resting.current);
    };
  }, []);
  // The page's HTML had the field before React: what was typed or focused
  // there goes on, unless a link brings this point. The search opens only for
  // a field still in use: over one already left, nothing would end it.
  useLayoutEffect(() => {
    const field = input.current!;
    const { index: at, type: typed, canSearch: visible } = latest.current;
    if (planner.snapshot().points[at]?.coord) return;
    const focused = document.activeElement === field;
    if (field.value) typed(field.value);
    else if (focused) planner.select(at);
    if (window.early?.takePointSubmit(field) && planner.typeCoordinates(at)) {
      clearTimeout(resting.current);
      if (focused && compactLayout())
        queueMicrotask(() => {
          if (document.activeElement === field)
            focusQuietly(
              row.current!.querySelector<HTMLElement>('.point-number')!,
            );
        });
      return;
    }
    if (focused && visible && compactLayout()) setSearching(true);
    if (focused)
      field.dispatchEvent(new Event(field.value ? 'input' : 'focus'));
  }, []);

  // Places that came with the field left stay until it is typed in again, or
  // its point is set some other way.
  useLayoutEffect(() => {
    if (
      !point.typed &&
      list.current!.children.length &&
      document.activeElement !== input.current
    )
      close.current?.();
  }, [point.typed]);

  /** Asks for the addresses the field names, near the map or elsewhere. */
  async function find(everywhere: boolean) {
    const text = input.current!.value.trim();
    const request = ++asking.current;
    awaited.current = true;
    /** Whether the field still asks for it: not left for another point's, typed
     * in, set or gone. */
    const asked = () =>
      request === asking.current &&
      !leftForAnother() &&
      planner
        .snapshot()
        .points.some(
          (now) => now.key === key && now.typed && now.value.trim() === text,
        );
    /** The point was set, or is gone, meanwhile: the list goes with it. */
    const answered = () => {
      if (request === asking.current) close.current?.();
    };
    close.current?.show();
    tell(SEARCHING);
    try {
      const places = await searchAddress(
        text,
        planner.current.state.nominatim,
        map.center(),
        everywhere,
        asked,
      );
      if (!asked()) return answered();
      elsewhere.current = everywhere;
      entered.current = true;
      close.current?.show(places);
      if (places.length) latest.current.tell(FOUND);
      else
        latest.current.tell(
          'No address found. Try a nearby street, city, or coordinates.',
          true,
        );
    } catch (error) {
      if (!asked()) return answered();
      close.current?.show([]);
      latest.current.tell(
        failure(
          error,
          'Address search unavailable. Try again later or paste coordinates.',
        ),
        true,
      );
    }
    awaited.current = false;
  }
  const refuse = (message: string) => {
    setRefused(point.value);
    tell(message, true);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (locked) return;
    close.current?.();
    clearTimeout(resting.current);
    if (planner.typeCoordinates(index) || parseCoordinates(point.value)) {
      leave();
      return;
    }
    const text = point.value.trim();
    if (text.length < 3) {
      refuse('Enter a place or valid coordinates.');
      return;
    }
    if (coordinatesMeant(text)) {
      refuse(
        'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).',
      );
      return;
    }
    void find(false);
  };
  const clear = () => {
    const field = input.current!;
    // It keeps the field's focus, so a phone's keyboard and the menu stay.
    field.focus();
    flushSync(() => {
      search();
      type('');
    });
    field.dispatchEvent(new Event('input'));
  };

  const invalid = refused === point.value && (point.typed || !point.coord);
  const role = index === 0 ? 'Start' : index === last ? 'Destination' : null;
  const placeholder =
    role === 'Start' ? 'Starting point' : (role ?? 'Add a stop');
  return (
    <li
      ref={row}
      className={`${selected ? 'selected' : ''} ${searching ? 'searching' : ''}`}
      onKeyDown={(event) => {
        if (
          !searching ||
          event.key !== 'Escape' ||
          event.nativeEvent.isComposing
        )
          return;
        event.preventDefault();
        leave();
      }}
    >
      {searching ? (
        <IconButton
          className="point-back"
          icon="back"
          label="Back"
          only
          onPointerDown={(event) => event.preventDefault()}
          onClick={leave}
        />
      ) : null}
      <button
        type="button"
        className="point-number"
        aria-label={t(`Select point ${index + 1}`)}
        aria-pressed={selected}
        title={t('Set on map')}
        onClick={() => {
          leave();
          planner.select(index);
          if (point.coord) map.panTo(point.coord);
        }}
      >
        {index + 1}
      </button>
      <div className="point-fields">
        <label htmlFor={`location-${index}`}>
          {t(role ?? `Stop ${index}`)}
        </label>
        <form className="point-location-form" onSubmit={submit}>
          <input
            ref={input}
            id={`location-${index}`}
            value={point.value}
            placeholder={searching ? NO_WIDTH : t(placeholder)}
            aria-describedby={
              searching && !point.value ? `hint-${index}` : undefined
            }
            autoComplete="off"
            aria-label={t(`Location of point ${index + 1}`)}
            aria-invalid={invalid || undefined}
            enterKeyHint="search"
            readOnly={locked}
            onFocus={() => {
              planner.select(index);
              // Going through the page with Tab changes nothing on it.
              if (!('keyboard' in document.body.dataset)) search();
            }}
            onClick={search}
            onKeyDown={({ key: pressed }) => {
              if (pressed === 'ArrowDown') search();
            }}
            onChange={({ target }) => {
              search();
              type(target.value);
            }}
            onBlur={() => {
              // Coordinates need nothing more of the search, also those that
              // rested and are the point already.
              const done = planner.typeCoordinates(index) || rested.current;
              rested.current = false;
              if (done) leave();
            }}
          />
          {searching ? (
            <span
              id={`hint-${index}`}
              className="point-hint"
              aria-hidden="true"
            >
              {t(narrow ? 'Address or place' : 'Address, place or coordinates')}
            </span>
          ) : null}
          <IconButton
            className="point-clear"
            icon="close"
            label={`Clear location of point ${index + 1}`}
            only
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              if (!locked) clear();
            }}
          />
          {/* Dragged, or moved by the arrow keys (src/point-order.ts). Two
              points trade places by Reverse alone. */}
          {last > 1 ? (
            <IconButton
              className="point-grip"
              icon="grip"
              label={`Move point ${index + 1}`}
              title={t('Drag or use the arrow keys to reorder')}
              only
              disabled={locked}
            />
          ) : null}
        </form>
        {/* Tab stops at it where it scrolls, so it has a name. */}
        <div
          className="point-search"
          role="group"
          aria-label={t(`Search of point ${index + 1}`)}
        >
          {/* The panel's own status, out of reach behind the search screen, is
              what says it elsewhere. */}
          <p
            className={`point-message ${message.error ? 'error' : ''} ${message.text === FOUND ? 'sr-only' : ''}`}
            role={searching ? 'status' : undefined}
            aria-hidden={searching ? undefined : true}
          >
            {t(message.text)}
          </p>
          <div
            ref={list}
            id={`suggestions-${index}`}
            className="suggestions"
            aria-label={t(`Results for point ${index + 1}`)}
          />
        </div>
      </div>
      {last > 1 ? (
        <IconButton
          className="point-remove"
          icon="close"
          label={`Remove point ${index + 1}`}
          only
          disabled={locked}
          onClick={() => planner.remove(index)}
        />
      ) : null}
    </li>
  );
}
