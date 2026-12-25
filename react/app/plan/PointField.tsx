import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import {
  addressAutocomplete,
  placeOption,
  type SearchAction,
} from '../../../src/autocomplete';
import { meters, parseCoordinates, type Coord } from '../../../src/core';
import { coordText, FAVORITE_ICONS } from '../../../src/favorite-dialog';
import { t } from '../../../src/i18n';
import {
  defaultPhotonUrl,
  searchAddress,
  shortName,
  type SearchResult,
} from '../../../src/search';
import { notify } from '../../../src/snackbar';
import { distanceUnits } from '../../../src/unit-preferences';
import { stepDistanceLabel } from '../../../src/units';
import type { PointView } from '../../session/planner-session';
import { IconButton } from '../Icon';
import { locale } from '../locale';
import { chooseOnMap, favorites, map, planner } from '../sessions';

/** Milliseconds typed coordinates rest before they become the point. */
const COORDINATES_REST = 600;
/** Text meant as coordinates, though it is none (`parseCoordinates`). */
const wrongCoordinates = (text: string) =>
  /^[\s(+-]*\d/.test(text) && /[,;]/.test(text);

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
      heading: n ? undefined : t('Favorite places'),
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

const menus = new Set<() => void>();
/** Closes the menu of whatever field shows one. */
export const closeMenus = () => menus.forEach((close) => close());

/** One point of the route: its number, its field and what the search finds. */
export function PointField({
  point,
  index,
  last,
  selected,
  locked,
}: {
  point: PointView;
  index: number;
  last: number;
  selected: boolean;
  locked: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const close = useRef<(() => void) | null>(null);
  /** What Enter found, for the text it was asked for and no other. */
  const [found, setFound] = useState<{ text: string; places: SearchResult[] }>({
    text: '',
    places: [],
  });
  /** The text Enter could not take, marked while the field shows it. */
  const [refused, setRefused] = useState<string | null>(null);
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { key } = point;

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
    planner.type(index, text);
    clearTimeout(resting.current);
    if (parseCoordinates(text))
      resting.current = setTimeout(
        () => planner.typeCoordinates(latest.current.index),
        COORDINATES_REST,
      );
  };
  // What the field's place in the route changes in what follows.
  const latest = useRef({ index, choose, type, locate });
  useLayoutEffect(() => {
    latest.current = { index, choose, type, locate };
  });
  // The menu is the current app's (src/autocomplete.ts), in a list React
  // leaves empty. It listens to the field for as long as that exists.
  useLayoutEffect(() => {
    const field = input.current!;
    close.current ??= addressAutocomplete(field, list.current!, {
      base: () => defaultPhotonUrl,
      center: () => map.center(),
      valid: () => field.isConnected,
      choose: ({ lat, lon, display_name }) => {
        const coord = parseCoordinates(`${lat},${lon}`);
        if (coord) latest.current.choose(coord, display_name.slice(0, 240));
      },
      pending: () => planner.say('Searching…'),
      completed: (count) =>
        planner.say(
          count
            ? 'Choose a place.'
            : 'No suggestions found. Press Enter to search addresses.',
        ),
      failed: () =>
        planner.say(
          'Suggestions unavailable. Press Enter to search addresses.',
        ),
      actions: () => [
        {
          label: 'My location',
          icon: 'locate',
          run: () => void latest.current.locate(),
        },
        {
          label: 'Choose on map',
          icon: 'pin',
          run: () => chooseOnMap(latest.current.index),
        },
        // Asked for before React hears of what was typed.
        ...favoriteChoices(latest.current.index, field.value, (coord, name) =>
          latest.current.choose(coord, name),
        ),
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
  // there goes on, unless a link brings this point.
  useLayoutEffect(() => {
    const field = input.current!;
    const { index: at, type: typed } = latest.current;
    if (planner.snapshot().points[at]?.coord) return;
    const focused = document.activeElement === field;
    if (field.value) typed(field.value);
    else if (focused) planner.select(at);
    if (focused)
      field.dispatchEvent(new Event(field.value ? 'input' : 'focus'));
  }, []);

  const refuse = (message: string) => {
    setRefused(point.value);
    planner.say(message, true);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (locked) return;
    close.current?.();
    clearTimeout(resting.current);
    if (planner.typeCoordinates(index)) return;
    const text = point.value.trim();
    if (text.length < 3) {
      refuse('Enter a place or valid coordinates.');
      return;
    }
    if (wrongCoordinates(text)) {
      refuse(
        'Invalid coordinates. Use latitude, longitude (for example: -22.90, -43.18).',
      );
      return;
    }
    /** Whether the field still asks for it: not typed in, set or gone. */
    const asked = () =>
      planner
        .snapshot()
        .points.some(
          (now) => now.key === key && now.typed && now.value.trim() === text,
        );
    planner.say('Searching…');
    try {
      const places = await searchAddress(text, planner.current.state.nominatim);
      if (!asked()) return;
      setFound({ text, places });
      if (places.length) planner.say('Choose a place.');
      else
        planner.say(
          'No address found. Try a nearby street, city, or coordinates.',
          true,
        );
    } catch {
      if (asked())
        planner.say(
          'Address search unavailable. Try again later or paste coordinates.',
          true,
        );
    }
  };
  const chooseFound = ({ lat, lon, display_name }: SearchResult) => {
    const coord = parseCoordinates(`${lat},${lon}`);
    if (coord) choose(coord, shortName(display_name));
    else planner.say('Search returned invalid coordinates.', true);
  };
  const clear = () => {
    const field = input.current!;
    // It keeps the field's focus, so a phone's keyboard and the menu stay.
    field.focus();
    flushSync(() => type(''));
    field.dispatchEvent(new Event('input'));
  };

  const places =
    point.typed && point.value.trim() === found.text ? found.places : [];
  const invalid = refused === point.value && (point.typed || !point.coord);
  const role = index === 0 ? 'Start' : index === last ? 'Destination' : null;
  const placeholder =
    role === 'Start' ? 'Starting point' : (role ?? 'Add a stop');
  return (
    <li className={selected ? 'selected' : ''}>
      <button
        type="button"
        className="point-number"
        aria-label={t(`Select point ${index + 1}`)}
        aria-pressed={selected}
        title={t('Set on map')}
        onClick={() => {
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
        <form
          className="point-location-form"
          onSubmit={(event) => void submit(event)}
        >
          <input
            ref={input}
            id={`location-${index}`}
            value={point.value}
            placeholder={t(placeholder)}
            autoComplete="off"
            aria-label={t(`Location of point ${index + 1}`)}
            aria-invalid={invalid || undefined}
            enterKeyHint="search"
            readOnly={locked}
            onFocus={() => planner.select(index)}
            onChange={({ target }) => type(target.value)}
            onBlur={() => planner.typeCoordinates(index)}
          />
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
          {/* Dragged, or moved by the arrow keys (src/point-order.ts). */}
          <IconButton
            className="point-grip"
            icon="grip"
            label={`Move point ${index + 1}`}
            title={t('Drag or use the arrow keys to reorder')}
            only
            disabled={locked}
          />
        </form>
        <div
          ref={list}
          id={`suggestions-${index}`}
          className="point-results suggestions"
          aria-label={t(`Results for point ${index + 1}`)}
        />
        <div
          id={`point-results-${index}`}
          className="point-results suggestions"
          role="group"
          aria-label={t(`Results for point ${index + 1}`)}
        >
          {places.map((place) => (
            <button
              key={`${place.lat},${place.lon},${place.display_name}`}
              ref={(button) => {
                if (button && !button.firstChild)
                  placeOption(button, place, (coord) =>
                    distanceFrom(index, coord),
                  );
              }}
              type="button"
              onClick={() => chooseFound(place)}
            />
          ))}
        </div>
      </div>
      <IconButton
        className="point-remove"
        icon="close"
        label={`Remove point ${index + 1}`}
        only
        disabled={locked || last < 2}
        onClick={() => planner.remove(index)}
      />
    </li>
  );
}
