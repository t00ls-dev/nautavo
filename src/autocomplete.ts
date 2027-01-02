import {
  coordinatesMeant,
  longEnough,
  placeHeadings,
  shortHan,
  type SearchResult,
} from './places';
import { photonSearch } from './search';
import { parseCoordinates, type Coord } from './core';
import { composing } from './dom';
import { icon, type IconName } from './icons';
import { listed, t } from './i18n';
import { scrollersOf } from './screen-keyboard';
import { dragged, type TouchAt } from './tap-hold';
import { swallowNextClick } from './touch-click';

/** Milliseconds a list has rested before a touch on it is a choice: the one
 * that stops it moving is not. */
const SETTLED = 100;
/** When each part of the page last scrolled: one listener for every list. */
const scrolls = new WeakMap<EventTarget, number>();
let watched = false;
function watchScrolls(): void {
  if (watched) return;
  watched = true;
  document.addEventListener(
    'scroll',
    ({ target, timeStamp }) => target && scrolls.set(target, timeStamp),
    { capture: true, passive: true },
  );
}
/** When `list`, or what scrolls it, last scrolled. */
function scrolled(list: Element): number {
  let last = -Infinity;
  const parts = scrollersOf(list);
  let next = parts.next();
  for (; !next.done; next = parts.next())
    last = Math.max(last, scrolls.get(next.value[0]) ?? last);
  return next.value ? Math.max(last, scrolls.get(document) ?? last) : last;
}

/** Whether `part` still moves with a scroll at `time`: a touch then only stops
 * it. */
export const stillScrolls = (part: Element, time: number) =>
  time - scrolled(part) < SETTLED;

/** A choice listed with the places: My location, Choose on map. */
export interface SearchAction {
  label: string;
  icon?: IconName;
  run: () => void;
  /** A short note at the end of the row, such as a distance. */
  detail?: string | undefined;
  /** A second line below the label, such as a favorite's address. */
  note?: string;
  /** A section title shown above this choice, such as Favorites. */
  heading?: string | undefined;
  /** How it reads: one of the field's commands, a place already saved, or a
   * way to search again, which shows apart from the rest. */
  look?: 'command' | 'saved' | 'again';
}
/** The list of a field: called, it closes. */
export interface PlaceMenu {
  (): void;
  /** Lists `places` for the field's text; without them, only what the field
   * itself offers for it. */
  show: (places?: SearchResult[]) => void;
}
/** The first part of a result's name as its title, the rest below it. */
export function splitPlace(name: string): [string, string] {
  const parts = name.split(',').map((part) => part.trim());
  return [parts[0], parts.slice(1).filter(Boolean).join(', ')];
}

export function addressAutocomplete(
  input: HTMLInputElement,
  list: HTMLElement,
  config: {
    base: () => string;
    center: () => Coord;
    valid: () => boolean;
    choose: (result: SearchResult) => void;
    pending: () => void;
    completed: (count: number) => void;
    failed: () => void;
    /** The list was closed, not by typing: what was said of it is past. */
    closed?: () => void;
    /** Choices shown first while the field has focus (none when read-only). */
    actions?: () => SearchAction[];
    /** Choices shown after the places found, or in their stead when there are
     * none. With them the places have headings, and those last found show
     * again as the field gets the focus with the same text. */
    after?: () => SearchAction[];
    /** Whether the list stays though the field has lost the focus. */
    kept?: () => boolean;
    /** A short distance label for a result, or null. */
    distance?: (coord: Coord) => string | null;
  },
): PlaceMenu {
  let timer: ReturnType<typeof setTimeout>;
  let blurTimer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let version = 0,
    active = -1,
    // The list holds only the actions, as built for typed text or not; a
    // place suggested or found is never in it then.
    actionsOnly: { typing: boolean } | null = null,
    last: { text: string; places: SearchResult[] } | null = null,
    // The text whose suggestions are awaited; and whether the field's text
    // waits for its composition to end.
    asked = '',
    held = false;
  watchScrolls();
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');
  list.setAttribute('role', 'listbox');
  input.autocapitalize = 'off';
  input.spellcheck = false;
  input.setAttribute('autocorrect', 'off');
  input.inputMode = 'search';
  const close = () => {
    version++;
    clearTimeout(timer);
    controller?.abort();
    asked = '';
    held = false;
    list.replaceChildren();
    actionsOnly = null;
    active = -1;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded', 'false');
  };
  const leave = () => {
    close();
    config.closed?.();
  };
  const option = (id: string, onChoose: () => void) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = `${list.id}-${id}`;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', 'false');
    button.tabIndex = -1;
    let pressed: TouchAt | null = null,
      // The last touch here dragged, scrolled or stopped a scroll: a click
      // that follows it chooses nothing.
      refused = false,
      done = false;
    const at = (event: PointerEvent): TouchAt => ({
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
    });
    const refuse = () => {
      pressed = null;
      refused = true;
    };
    const choose = () => {
      if (done) return;
      done = true;
      leave();
      onChoose();
    };
    // The field keeps focus where the browser allows it. On phones the
    // keyboard closes and the panel moves under the finger before a click
    // arrives, so a touch chooses when it lifts on the same option.
    button.onpointerdown = (event) => {
      event.preventDefault();
      pressed = at(event);
      refused = false;
      if (event.pointerType !== 'mouse' && stillScrolls(list, pressed.time))
        refuse();
    };
    button.onpointermove = (event) => {
      if (
        event.pointerType !== 'mouse' &&
        pressed &&
        dragged(pressed, at(event))
      )
        refuse();
    };
    button.onpointercancel = refuse;
    button.onpointerleave = () => (pressed = null);
    button.onpointerup = (event) => {
      if (!pressed || event.pointerType === 'mouse') return;
      if (scrolled(list) > pressed.time || dragged(pressed, at(event))) {
        refuse();
        return;
      }
      event.preventDefault();
      choose();
      // The list is gone and the panel may move, so the click the browser
      // sends after this touch would press what is now under the finger (#256).
      swallowNextClick();
    };
    // A keyboard's or a screen reader's press has no `detail`.
    button.onclick = (event) => {
      if (!refused || !event.detail) choose();
    };
    list.append(button);
    return button;
  };
  /**
   * The actions alone, as the field gets focus or its text changes. Once
   * something is typed, the field's commands (My location, Choose on map)
   * give way to the places: only favorites matching the text stay.
   */
  const showActions = (typing = false) => {
    if (input.readOnly || !config.actions) return;
    actionsOnly = { typing };
    config.actions().forEach((action, i) => {
      if (!typing || action.look === 'saved') offer(`action-${i}`, action);
    });
    input.setAttribute('aria-expanded', String(list.children.length > 0));
  };
  const head = (text: string) => {
    const heading = document.createElement('div');
    heading.className = 'suggestion-heading';
    heading.setAttribute('role', 'presentation');
    heading.textContent = text;
    list.append(heading);
  };
  const offer = (id: string, action: SearchAction) => {
    if (action.heading) head(action.heading);
    const button = option(id, action.run);
    button.className = {
      command: 'suggestion-action',
      saved: 'suggestion-place suggestion-saved',
      again: 'suggestion-again',
    }[action.look ?? 'command'];
    const label = document.createElement('span');
    if (action.note) {
      const name = document.createElement('b');
      name.textContent = action.label;
      const more = document.createElement('small');
      more.textContent = action.note;
      label.append(name, ' ', more);
    } else label.textContent = action.label;
    if (action.icon) button.append(icon(action.icon));
    button.append(label);
    if (action.detail) {
      const detail = document.createElement('em');
      detail.textContent = action.detail;
      button.append(detail);
    }
    if (config.after && action.look !== 'saved') button.append(icon('chevron'));
    const spoken = [action.label, action.note, action.detail].filter(Boolean);
    if (spoken.length > 1) button.setAttribute('aria-label', listed(spoken));
  };
  /** The places found for the field's text, after its favorites, and what is
   * offered beyond them. */
  const addPlaces = (places: SearchResult[]) => {
    if (places.length) {
      actionsOnly = null;
      last = { text: input.value.trim(), places };
    }
    const headings = config.after && places.length && placeHeadings(places);
    places.forEach((place, i) => {
      const heading = headings && headings.get(i);
      if (heading) head(heading);
      placeOption(
        option(String(i), () => config.choose(place)),
        place,
        config.distance,
      );
    });
    config.after?.().forEach((action, i) => offer(`after-${i}`, action));
    input.setAttribute('aria-expanded', String(list.children.length > 0));
  };
  const menu: PlaceMenu = Object.assign(leave, {
    show(places?: SearchResult[]) {
      close();
      // Found with the field left meanwhile: they wait for it.
      if (document.activeElement !== input && !config.kept?.()) {
        if (places) last = { text: input.value.trim(), places };
        return;
      }
      showActions(true);
      if (places) addPlaces(places);
    },
  });
  input.addEventListener('focus', () => {
    clearTimeout(blurTimer);
    if (!list.children.length) {
      const text = input.value.trim();
      const known = config.after && last?.text === text && last.places;
      if (known && text && !input.readOnly) menu.show(known);
      else showActions();
    } else if (actionsOnly) {
      // Back within the moment a blur leaves the list: the actions are built
      // again, since what they show (a favorite just saved, This point) may
      // have changed meanwhile (#373). Places already suggested stay.
      const { typing } = actionsOnly;
      list.replaceChildren();
      active = -1;
      input.removeAttribute('aria-activedescendant');
      showActions(typing);
    }
  });
  /** Asks for suggestions for the field's text once it has rested. */
  const suggest = () => {
    const query = input.value.trim();
    if (
      !longEnough(query) ||
      parseCoordinates(query) ||
      /^[\s()+\d.,;-]+$/.test(query) ||
      coordinatesMeant(query)
    )
      return;
    asked = query;
    const requestVersion = version;
    timer = setTimeout(() => {
      config.pending();
      controller = new AbortController();
      void photonSearch(
        query,
        config.base(),
        config.center(),
        controller.signal,
      )
        .then((results) => {
          if (
            requestVersion !== version ||
            !config.valid() ||
            !input.isConnected ||
            input.value.trim() !== query
          )
            return;
          asked = '';
          // The keyboard put down, the search of a phone goes on. A field
          // left, as one no longer the search's screen, ends it.
          if (document.activeElement !== input && !config.kept?.()) {
            leave();
            return;
          }
          addPlaces(results);
          config.completed(results.length);
        })
        .catch((error: unknown) => {
          if (
            requestVersion === version &&
            (error as Error | null)?.name !== 'AbortError' &&
            config.valid()
          ) {
            asked = '';
            addPlaces([]);
            config.failed();
          }
        });
    }, 300);
  };
  input.addEventListener('input', (event) => {
    const query = input.value.trim();
    // Committing a composition, or a space after it, leaves a text of two
    // characters as it was asked for; one answered comes from the cache.
    if (asked && query === asked && query.length < 3) return;
    close();
    showActions(input.value !== '');
    // Japanese and Chinese conversions pass through candidates. A Korean
    // keyboard keeps the last syllable in composition, so Hangul is not held.
    held = event.isComposing && shortHan(query);
    if (!held) suggest();
  });
  // Browsers differ in whether an input event follows this one.
  input.addEventListener('compositionend', () => {
    if (!held) return;
    held = false;
    suggest();
  });
  input.addEventListener('keydown', (event) => {
    if (composing(event)) return;
    const options = [
      ...list.querySelectorAll<HTMLButtonElement>('[role=option]'),
    ];
    if (
      (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
      options.length
    ) {
      event.preventDefault();
      active =
        active < 0
          ? event.key === 'ArrowDown'
            ? 0
            : options.length - 1
          : (active + (event.key === 'ArrowDown' ? 1 : options.length - 1)) %
            options.length;
      options.forEach((option, i) =>
        option.setAttribute('aria-selected', String(i === active)),
      );
      input.setAttribute('aria-activedescendant', options[active].id);
      options[active].scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' && active >= 0 && options[active]) {
      event.preventDefault();
      options[active].click();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      leave();
    }
  });
  // Losing focus closes the list a moment later, so a choice on its way
  // (a tap that blurred the field first) still lands.
  input.addEventListener('blur', () => {
    clearTimeout(blurTimer);
    blurTimer = setTimeout(() => {
      if (document.activeElement !== input && !config.kept?.()) leave();
    }, 300);
  });
  return menu;
}
/**
 * One place in a list of places: pin, name, the rest of its address and the
 * distance, with all of it as its accessible name. Suggestions while
 * typing and the results of an Enter search share it (#214).
 */
export function placeOption(
  button: HTMLButtonElement,
  result: SearchResult,
  distance?: (coord: Coord) => string | null,
): HTMLButtonElement {
  button.classList.add('suggestion-place');
  const [first, rest] = splitPlace(result.display_name);
  const { title = first, detail = rest, approximate } = result;
  const text = document.createElement('span');
  const name = document.createElement('b');
  name.textContent = title;
  text.append(name);
  if (detail) {
    const more = document.createElement('small');
    more.textContent = detail;
    text.append(more);
  }
  const mark = approximate ? t('Number not found') : '';
  if (mark) {
    const unsure = document.createElement('strong');
    unsure.textContent = mark;
    text.append(unsure);
  }
  button.append(icon('pin'), text);
  const coord = parseCoordinates(`${result.lat},${result.lon}`);
  const away = coord && distance?.(coord);
  if (away) {
    const label = document.createElement('em');
    label.textContent = away;
    button.append(label);
  }
  button.setAttribute(
    'aria-label',
    listed([title, ...detail.split(' · '), mark, away].filter(Boolean)),
  );
  return button;
}
