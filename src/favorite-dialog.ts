import { addressAutocomplete, placeOption, splitPlace } from './autocomplete';
import { parseCoordinates, type Coord } from './core';
import { byId as $, REPEAT_MS } from './dom';
import { focusQuietly } from './focus-ring';
import { t } from './i18n';
import { icon, type IconName } from './icons';
import {
  FavoriteNameTaken,
  type FavoriteKind,
  type SeenFavorite,
} from './saved-routes';
import type { SearchResult } from './search';

/** The icon of each kind of favorite place (#52). */
export const FAVORITE_ICONS: Record<FavoriteKind, IconName> = {
  home: 'home',
  work: 'work',
  place: 'star',
};
/** The default name a kind suggests while the name field is empty. */
const KIND_NAMES: Partial<Record<FavoriteKind, string>> = {
  home: 'Home',
  work: 'Work',
};
/** A place's coordinates as shown when it has no address. */
export const coordText = (coord: Coord) =>
  coord.map((n) => n.toFixed(5)).join(', ');

const LOCATING = 'Finding your location…';

export interface FavoriteEdit {
  title: string;
  name: string;
  kind: FavoriteKind;
  /** The place, unless the sheet starts empty to add a new favorite. */
  coord?: Coord;
  /** The place's address, if known. */
  place?: string | undefined;
  /** Stores the choice, over `replaces` when it has the name; a rejection
   * keeps the sheet open with its message, and one for a name in use
   * (`FavoriteNameTaken`) asks whether to replace it. */
  save: (
    name: string,
    kind: FavoriteKind,
    coord: Coord,
    place?: string,
    replaces?: SeenFavorite,
  ) => Promise<unknown>;
  /** Says it was stored, once the sheet has closed. */
  saved: () => void;
}

/**
 * The app's own sheet to name a favorite, choose its icon and its place,
 * instead of the browser's prompt (which shows the site address and offers
 * to block the page's dialogs). The place field searches like a point's:
 * suggestions while typing, Enter for an address search, pasted
 * coordinates and My location.
 */
export function favoriteDialog(services: {
  /** Photon server, map center and Nominatim search, as the points use. */
  base: () => string;
  center: () => Coord;
  search: (query: string, isCurrent: () => boolean) => Promise<SearchResult[]>;
  /** The device's position, after the tap that asks for it. */
  locate: () => Promise<Coord>;
  /** Lets the user refine an approximate result on the planner's map. */
  pick: (coord: Coord, done: (chosen: Coord | null) => void) => void;
}) {
  const dialog = $<HTMLDialogElement>('favorite-dialog'),
    form = $<HTMLFormElement>('favorite-form'),
    name = $<HTMLInputElement>('favorite-name'),
    where = $<HTMLInputElement>('favorite-where'),
    results = $('favorite-where-results'),
    progress = $('favorite-progress'),
    error = $('favorite-error'),
    save = $('favorite-save'),
    rename = $('favorite-rename'),
    replace = $('favorite-replace'),
    cancel = $('favorite-cancel');
  for (const span of dialog.querySelectorAll<HTMLElement>('[data-icon]'))
    span.prepend(icon(span.dataset.icon as IconName));
  const kinds = [
    ...form.querySelectorAll<HTMLInputElement>('input[name=favorite-kind]'),
  ];
  let current: FavoriteEdit | null = null;
  /** The place chosen in the sheet, and the text the field showed for it. */
  let chosen: {
    coord: Coord;
    place?: string | undefined;
    shown: string;
  } | null = null;
  /** The favorite that has the name, while the sheet asks whether to replace
   * it, and when it asked. */
  let asked: { holder: SeenFavorite; at: number } | null = null;
  /** Whether `edit` is still what the sheet is open for: an answer that comes
   * later than that is not for what it shows. */
  const asking = (edit: FavoriteEdit | null) => dialog.open && current === edit;
  const kind = () =>
    (kinds.find((k) => k.checked)?.value ?? 'place') as FavoriteKind;
  const showQuestion = (question: typeof asked) => {
    asked = question;
    save.hidden = !!question;
    rename.hidden = replace.hidden = !question;
  };
  /** Takes away what the sheet says, and what it asks with it. */
  const clear = () => {
    error.hidden = true;
    showQuestion(null);
  };
  /** What the place waits for; nothing once it came, failed or was left. */
  const wait = (message = '') => {
    progress.textContent = t(message);
    if (message) clear();
  };
  const locating = () => progress.textContent === t(LOCATING);
  const fail = (message: string) => {
    wait();
    showQuestion(null);
    error.textContent = t(message);
    error.hidden = false;
  };
  const askToReplace = (holder: SeenFavorite) => {
    fail(
      'A favorite with this name already exists. Replace it or use another name?',
    );
    showQuestion({ holder, at: performance.now() });
    // Save, which may have it, leaves.
    focusQuietly(rename);
    // The last of what it offers, with all the rest above it.
    cancel.scrollIntoView({ block: 'nearest' });
  };
  /** Another name is not the one asked about. */
  const renamed = () => {
    if (asked) clear();
  };
  const choose = (coord: Coord, place?: string) => {
    wait();
    const shown = place ?? coordText(coord);
    chosen = { coord, place, shown };
    where.value = shown;
    where.removeAttribute('aria-invalid');
    results.replaceChildren();
    clear();
    // A place found by search suggests a name when there is none yet.
    if (place && !name.value.trim()) name.value = splitPlace(place)[0];
  };
  const chooseResult = (result: SearchResult) => {
    const coord = parseCoordinates(`${result.lat},${result.lon}`);
    if (!coord) return;
    const place = result.display_name.slice(0, 240);
    if (!result.approximate) {
      choose(coord, place);
      return;
    }
    const edit = current;
    dialog.close();
    services.pick(coord, (picked) => {
      if (current !== edit || dialog.open) return;
      dialog.showModal();
      if (picked) choose(picked, picked === coord ? place : undefined);
      dialog.focus();
    });
  };
  const closeSuggestions = addressAutocomplete(where, results, {
    base: services.base,
    center: services.center,
    valid: () => dialog.open,
    choose: chooseResult,
    pending: () => undefined,
    completed: () => undefined,
    failed: () => undefined,
    actions: () => [
      {
        label: 'My location',
        icon: 'locate',
        run: () => {
          const edit = current;
          wait(LOCATING);
          void services.locate().then(
            (coord) => {
              if (asking(edit)) choose(coord);
            },
            () => {
              // A search asked for since is what the sheet waits for.
              if (asking(edit) && locating())
                fail('Your location is not available.');
            },
          );
        },
      },
    ],
  });
  // A search is for what was in the field then; My location still comes.
  where.addEventListener('input', () => {
    if (!locating()) wait();
  });
  // Enter in the place field searches (or takes coordinates); it never
  // saves the sheet.
  where.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing)
      return;
    event.preventDefault();
    closeSuggestions();
    const query = where.value.trim();
    const coord = parseCoordinates(query);
    if (coord) return choose(coord);
    if (query.length < 3) return fail('Enter a place or valid coordinates.');
    const edit = current;
    // Its answer is for another text, or My location was chosen since.
    const left = () =>
      !asking(edit) || where.value.trim() !== query || locating();
    wait('Searching…');
    void services
      .search(query, () => !left())
      .then(
        (found) => {
          if (left()) return;
          wait(found.length ? 'Choose a place.' : '');
          if (!found.length)
            return fail(
              'No address found. Try a nearby street, city, or coordinates.',
            );
          results.replaceChildren(
            ...found.map((r) => {
              const button = document.createElement('button');
              button.type = 'button';
              placeOption(button, r);
              button.onclick = () => chooseResult(r);
              return button;
            }),
          );
        },
        () => {
          if (!left()) fail('Search is unavailable right now.');
        },
      );
  });
  // Home and Work fill an empty name, or replace the other's default.
  for (const k of kinds)
    k.onchange = () => {
      const defaults = Object.values(KIND_NAMES).map((n) => t(n));
      const suggested = KIND_NAMES[kind()];
      if (suggested && (!name.value.trim() || defaults.includes(name.value))) {
        name.value = t(suggested);
        renamed();
      }
    };
  name.addEventListener('input', renamed);
  cancel.onclick = () => dialog.close();
  dialog.addEventListener('close', () => closeSuggestions());
  const store = (replaces?: SeenFavorite) => {
    if (!current) return;
    // Text typed but not chosen is not a place yet.
    if (where.value.trim() !== chosen?.shown) {
      const coord = parseCoordinates(where.value);
      if (coord) choose(coord);
      else {
        where.setAttribute('aria-invalid', 'true');
        where.focus();
        return fail('Choose the place from the search, or paste coordinates.');
      }
    }
    const edit = current,
      place = chosen;
    if (!place) return;
    clear();
    const { coord, place: address } = place;
    void edit.save(name.value, kind(), coord, address, replaces).then(
      () => {
        // Saved even if the sheet was left meanwhile, or is on another by now.
        if (asking(edit)) dialog.close();
        edit.saved();
      },
      (e: unknown) => {
        if (!asking(edit)) return;
        if (e instanceof FavoriteNameTaken) return askToReplace(e.holder);
        fail((e as Error).message);
        name.focus();
      },
    );
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    store();
  };
  /** Does `act` for an answer to the question: the press that asked, repeated,
   * is none. */
  const answers = (act: (holder: SeenFavorite) => void) => () => {
    if (asked && performance.now() - asked.at >= REPEAT_MS) act(asked.holder);
  };
  rename.onclick = answers(() => {
    clear();
    name.focus();
    name.select();
  });
  replace.onclick = answers(store);
  // Nor is a key still held down, for however long, whatever the sheet shows.
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.repeat) event.preventDefault();
  });
  return (edit: FavoriteEdit) => {
    current = edit;
    wait();
    $('favorite-title').textContent = t(edit.title);
    name.value = edit.name;
    clear();
    for (const k of kinds) k.checked = k.value === edit.kind;
    dialog.showModal();
    // No field takes the focus on opening, so the phone's keyboard stays
    // down until a field is tapped; Tab goes on from the dialog itself.
    dialog.focus();
    if (edit.coord) {
      choose(edit.coord, edit.place);
      name.value = edit.name;
    } else {
      // A new favorite starts from the place: search it, paste coordinates
      // or use My location.
      chosen = null;
      where.value = '';
      where.removeAttribute('aria-invalid');
      results.replaceChildren();
    }
  };
}
