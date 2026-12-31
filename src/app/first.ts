import { pressesBlank } from '../app-nav';
import { byId, optionalById } from '../dom';
import { focusQuietly, watchInput } from '../focus-ring';
import {
  askedLanguage,
  isTranslated,
  otherParameters,
  pageQuery,
  preferredLanguage,
  withLanguage,
} from '../language';
import { lastPress } from '../last-press';
import { popupMenu } from '../popup-menu';
import { webglSupported } from '../webgl';
import { chooseFile } from './choose-file';
import { APP_RUNS, FIRST_WORDS, KEPT, type Early } from './first-words';

// The page's own script before React's, as a file the security policy allows.
// The page loads it twice (config/pages.ts gives each its files).
//
// In the head, before anything shows, it chooses which language of the page's
// HTML (src/layouts/AppLayout.astro) shows, which only the device knows, and
// asks for it where it is not the default, each a file apart. `data-first` stays
// in <html> until React has taken the page over: with the language still to
// come, then empty.
//
// After the page's HTML, it puts that language in, and asks for the files of
// what follows the first screen (src/app/startup.ts) while the app's own
// come. Asked for with them, they would share the connection; only by the app
// as it runs, they would leave it idle for a round trip and more. So each is
// asked for as the ones before it end, in the order in which a person may miss
// them: the words of the languages kept ahead (KEPT_AHEAD) and the other areas
// as the first of the app's large files ends, with React's still on the way,
// so they are there as the page answers; the navigation as React's file, the
// last, ends; the forecast, the sync and the map as that begins to come; and
// then the part that nobody comes to first. They are only brought: the app says
// when each runs.
//
// The development server serves it at one address for both, with none of those
// files: the words are in the page, and the app asks for each part as it runs.

const page = document.documentElement;

/** What a button says of itself, which pressing it changes. */
const stateOf = (button: Element) =>
  ['expanded', 'pressed', 'selected']
    .map((name) => button.getAttribute(`aria-${name}`))
    .join();
/**
 * Answers the buttons of the page's HTML until React does, whose files are
 * still to come. Two need none of them and answer at once: More, whose menu
 * holds links, and Import in the empty Plan, whose file is kept as any other.
 * Of the others the last one pressed is pressed again once React has the page,
 * if it is still there for the same thing.
 */
function answerPresses(): void {
  watchInput();
  // A point field can submit before React listens. Its later edits supersede
  // that submit.
  const pointSubmits = new WeakMap<HTMLInputElement, string>();
  addEventListener('input', ({ target }) => {
    if ('first' in page.dataset && target instanceof HTMLInputElement)
      pointSubmits.delete(target);
  });
  addEventListener('submit', (event) => {
    if (!('first' in page.dataset)) return;
    event.preventDefault();
    const form = event.target;
    if (
      !(form instanceof HTMLFormElement) ||
      !form.matches('.point-location-form')
    )
      return;
    const field = form.querySelector('input');
    if (field) pointSubmits.set(field, field.value);
  });
  /** Closes More's menu and unwires it, once a press has wired it. */
  let leaveMore: (() => void) | undefined;
  const wireMore = (button: HTMLElement) => {
    const menu = byId('more-menu');
    const wired = new AbortController();
    const { signal } = wired;
    const show = popupMenu(button, menu, { modal: true, signal });
    return () => {
      early.more = !menu.hidden;
      show(false);
      wired.abort();
    };
  };
  addEventListener(
    'click',
    (event) => {
      if (!('first' in page.dataset) || !(event.target instanceof Element))
        return;
      const control = event.target.closest<HTMLElement>('a, button');
      if (!control) return;
      if (control.closest('#app-nav') && pressesBlank(event, control)) return;
      if (control.id === 'start-import') chooseFile();
      // Its own listener, put now, hears this press too.
      else if (control.id === 'nav-more') leaveMore ??= wireMore(control);
    },
    true,
  );
  /** What the button last pressed said of itself then. */
  let state = '';
  const pressed = lastPress((target) => {
    const button = target.closest('button');
    if (!button || ['nav-more', 'start-import'].includes(button.id))
      return null;
    // The page shows no point of a link's route yet: another is there later.
    if ('route' in page.dataset && button.closest('#points')) return null;
    state = stateOf(button);
    return button;
  });
  let focused: Element | null = null;
  const early: Early = {
    more: false,
    takePointSubmit: (field) => {
      const value = pointSubmits.get(field);
      pointSubmits.delete(field);
      return value === field.value;
    },
    leave: () => {
      focused = document.activeElement;
      leaveMore?.();
    },
    press: () => {
      const kept = pressed();
      /** The same control, in a page that may have been drawn anew. */
      const now = (control: Element) =>
        control.isConnected
          ? (control as HTMLElement)
          : optionalById(control.id);
      const holder = focused && now(focused);
      const { body } = document;
      if (holder && holder !== body && document.activeElement === body)
        focusQuietly(holder);
      for (const button of kept.map(now))
        if (
          button?.getClientRects().length &&
          !button.closest('[inert]') &&
          stateOf(button) === state
        )
          button.click();
    },
  };
  window.early = early;
}
const { words, dictionaries, app, next, navigation, soon, map, later } =
  document.currentScript!.dataset;
/** Asks for `files`, their addresses with a space between them, behind all
 * else where the connection has an order and it can wait (`low`). */
const bring = (files: string, low = false) => {
  for (const href of files.split(' ')) {
    const link = document.createElement('link');
    Object.assign(
      link,
      href.endsWith('.css')
        ? { rel: 'preload', as: 'style', href }
        : { rel: 'modulepreload', href },
    );
    if (low) link.fetchPriority = 'low';
    document.head.append(link);
  }
};

if (import.meta.env.DEV ? !document.body : words) {
  const asked = askedLanguage();
  const language = asked ?? preferredLanguage();
  page.dataset.first = language;
  if (isTranslated(language) && !import.meta.env.DEV) {
    /** The file of the page's language in `files`, one of each. */
    const own = (files: string) =>
      (JSON.parse(files) as Record<string, string>)[language];
    const script = document.createElement('script');
    Object.assign(script, { id: 'words', src: own(words!) });
    // One that failed before the page's end is not waited for there.
    script.addEventListener('error', () => script.remove());
    document.head.append(script);
    bring(own(dictionaries!));
  }
  // A link's route comes with React: nothing says meanwhile there is none.
  if (/^#v\d=/.test(location.hash)) page.dataset.route = '';
  answerPresses();
  // What is chosen in a field before React listens, which draws it as it was
  // kept, or draws the page anew: the last choice of each, for that field to
  // take as its own (`takeChosen`). Heard as early as the browser says it, not
  // at the `change` that follows: with the app about to take the page over,
  // React does so within the first of these events.
  const chosen = (window.chosen = new Map());
  for (const type of ['click', 'input'])
    addEventListener(
      type,
      ({ target }) => {
        if (!('first' in page.dataset)) return;
        if (target instanceof HTMLSelectElement) {
          // The click only opens it.
          if (type === 'input') chosen.set(target.id, target.value);
        } else if (target instanceof HTMLInputElement) {
          if (target.type === 'checkbox') chosen.set(target.id, target.checked);
          else if (target.files?.length) chosen.set(target.id, target.files[0]);
        }
      },
      true,
    );
  // A link pressed before React listens is followed by the browser itself, to
  // an address of the page's HTML, which knows nothing of this one: it takes
  // its route, its other parameters and the language it asks for. Without one
  // asked for, the area finds it again, in the route or on the device.
  for (const type of ['click', 'auxclick'])
    addEventListener(
      type,
      ({ target }) => {
        if (!('first' in page.dataset)) return;
        const link = (target as Element).closest('a');
        if (link?.origin !== location.origin) return;
        // Not the brand's, which is a part of this page (`#`).
        if (link.getAttribute('href')!.startsWith('/'))
          link.search = withLanguage(
            otherParameters(location.search),
            asked ? pageQuery(asked) : '',
          );
        if ('route' in page.dataset && !link.hash) link.hash = location.hash;
      },
      true,
    );
} else {
  /** The page's HTML in its language, where that is not the one it is in. */
  const template = () =>
    optionalById<HTMLTemplateElement>(`words-${page.dataset.first}`);
  const shown = () => {
    const words = template();
    if (words) {
      document.querySelector('#app')!.replaceChildren(words.content);
      document.title = words.dataset.title!;
      page.lang = page.dataset.first!;
      words.remove();
    }
    page.dataset.first = '';
    document.dispatchEvent(new Event(FIRST_WORDS));
  };
  const script = document.querySelector('#words');
  if (!script || template()) shown();
  // Without them the page goes on in English, until React writes it.
  else for (const end of ['load', 'error']) script.addEventListener(end, shown);
}

if (!words && !import.meta.env.DEV) {
  /** Resolves once `href` came, which it may have, from the cache, already. */
  const come = (href: string) => {
    const link = document.querySelector<HTMLLinkElement>(
      `link[href="${href}"]`,
    )!;
    return new Promise<void>((resolve) => {
      if (performance.getEntriesByName(link.href).length) resolve();
      else
        for (const end of ['load', 'error'])
          link.addEventListener(end, () => resolve(), { once: true });
    });
  };
  // In a language kept ahead the words are on their way already.
  const [start, core, library] = app!.split(' ');
  // The words and the other areas before the app's own files end, for about as
  // long as an answer takes; the app waits for the last of them (`kept`). The
  // page of another area has `next` among its own files, which the words would
  // only hold back.
  const asked = come(document.body.dataset.area === 'plan' ? start : core).then(
    () => {
      bring(next!);
      void Promise.all(next!.split(' ').map(come)).then(() => {
        page.dataset[KEPT] = '';
        document.dispatchEvent(new Event(KEPT));
      });
    },
  );
  let guided: Promise<void> | undefined;
  /** Asks for the navigation, once; done as its stylesheet, small, came, as
   * its own file begins to. */
  const guide = () => {
    if (!guided) {
      bring(navigation!);
      guided = come(navigation!.split(' ').at(-1)!);
    }
    return guided;
  };
  // As the app's last file ends, or as the app runs: a browser says either one
  // first. Then at once, before the app's work, which holds what waits for a
  // promise: what it takes ends right after the words.
  let wordsAsked = false;
  void asked.then(() => (wordsAsked = true));
  const runs = new Promise<void>((resolve) =>
    document.addEventListener(
      APP_RUNS,
      () => {
        if (wordsAsked) void guide();
        resolve();
      },
      { once: true },
    ),
  );
  const followed = Promise.race([come(library), runs])
    .then(() => asked)
    .then(guide);
  // MapLibre, only where there will be a map. Asking takes a moment, which on
  // a slow connection there is while the app comes; elsewhere the app first.
  const drawable = new Promise<boolean>((resolve) => {
    const ask = () => resolve(webglSupported());
    if ('requestIdleCallback' in window) requestIdleCallback(ask);
    else setTimeout(ask, 200);
  });
  void drawable.then(async (can) => {
    await followed;
    bring(soon!);
    if (can) {
      bring(map!);
      // MapLibre, by far the largest.
      await come(map!.split(' ')[0]);
    }
    if (later) bring(later, true);
  });
}
