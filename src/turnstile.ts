// Cloudflare Turnstile for the account's sign-in (docs/ACCOUNTS.md): the
// Worker sends a code only with a pass. Its script never loads with the
// page: the sign-in sheet shows its widget from the moment it opens, with a
// pass ready for its first code (`visibleCheck`); a new code and the
// deletion ask for a pass only then, the widget showing only when Cloudflare
// asks the person something (`turnstilePass`).
import { TURNSTILE_SCRIPT } from './account-format';
import { getLanguage } from './i18n';
/** How long a pass may take, the person's answer to a challenge included. */
const PASS_MS = 120_000;
/** The narrowest room the full widget fits; below it, the compact one. */
const FULL_WIDTH = 300;

/** The part of Turnstile's script the app uses. */
interface TurnstileApi {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      execution: 'execute' | 'render';
      appearance: 'interaction-only' | 'always';
      'refresh-expired'?: 'auto';
      size: 'normal' | 'compact' | 'flexible';
      theme: 'light';
      language: string;
      callback: (token: string) => void;
      'error-callback': () => void;
      'expired-callback': () => void;
      'timeout-callback': () => void;
    },
  ): string;
  execute(widget: string): void;
  reset(widget: string): void;
  remove(widget: string): void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** Turnstile did not load or give a pass; the caller says it in its words. */
class TurnstileFailure extends Error {
  override name = 'TurnstileFailure';
}

let script: Promise<TurnstileApi> | null = null;
function loadScript(): Promise<TurnstileApi> {
  script ??= new Promise<TurnstileApi>((resolve, reject) => {
    const element = document.createElement('script');
    element.src = TURNSTILE_SCRIPT;
    element.async = true;
    element.onload = () =>
      window.turnstile
        ? resolve(window.turnstile)
        : reject(new TurnstileFailure());
    element.onerror = () => reject(new TurnstileFailure());
    document.head.append(element);
  }).catch((error: unknown) => {
    // A failed load is tried again at the next code asked for.
    script = null;
    throw error;
  });
  return script;
}

/** The widget's size for the room `container` has. */
export const widgetSize = (width: number): 'normal' | 'compact' =>
  width >= FULL_WIDTH ? 'normal' : 'compact';

/** The size that fills `width`, as wide as the form's field and button (300
 * px at least): the same in both steps of the sign-in. */
const fillingSize = (width: number) =>
  widgetSize(width) === 'normal' ? 'flexible' : 'compact';

let widget: { api: TurnstileApi; id: string; fail: () => void } | null = null;

/**
 * A Turnstile pass for one code, from a widget in `container` (inside the
 * dialog that asks, so a challenge can be answered there). Each pass is
 * used once: the widget is removed after it. With `fill` it takes the width
 * of the form holding `container`, which has none of its own while empty.
 */
export async function turnstilePass(
  container: HTMLElement,
  fill = false,
): Promise<string> {
  const api = await loadScript();
  if (widget) widget.api.remove(widget.id);
  return new Promise<string>((resolve, reject) => {
    const fail = () => {
      clear();
      reject(new TurnstileFailure());
    };
    const timer = setTimeout(fail, PASS_MS);
    const clear = () => {
      clearTimeout(timer);
      if (widget?.id === id) {
        api.remove(id);
        widget = null;
      }
    };
    const id = api.render(container, {
      sitekey: import.meta.env.VITE_PUBLIC_TURNSTILE_SITE_KEY,
      execution: 'execute',
      appearance: 'interaction-only',
      size: fill
        ? fillingSize(container.parentElement!.clientWidth)
        : widgetSize(container.clientWidth),
      // The app is light, whatever the system's scheme.
      theme: 'light',
      language: getLanguage() === 'pt' ? 'pt-br' : 'en',
      callback: (token) => {
        clear();
        resolve(token);
      },
      'error-callback': fail,
      'expired-callback': fail,
      'timeout-callback': fail,
    });
    widget = { api, id, fail };
    api.execute(id);
  });
}

/** Gives up the pass being waited for, if any: it fails, its widget gone. */
export function dropPass(): void {
  widget?.fail();
}

/** A widget always in view, with a pass for each code asked for. */
export interface VisibleCheck {
  /** The widget's pass, waiting for it if it is not ready yet. */
  pass(): Promise<string>;
  /** Checks again for another code, once the last pass was used. */
  renew(): void;
  /** Takes the widget away. */
  remove(): void;
}

/**
 * Shows Turnstile's widget in `container` at once and keeps a pass ready:
 * Cloudflare checks the browser while the person types, and asks something
 * in the widget only when it doubts. A pass serves one code. The widget keeps
 * showing the check it passed while that code is asked for, and checks again
 * only when another pass is needed (`renew`, or the next `pass`).
 */
export function visibleCheck(container: HTMLElement): VisibleCheck {
  let token: string | null = null;
  let waiting: {
    resolve: (token: string) => void;
    reject: (error: Error) => void;
  }[] = [];
  let removed = false;
  let failed = false;
  /** The widget's last pass was used: the next code needs another. */
  let spent = false;
  const settle = (error?: Error) => {
    const all = waiting;
    waiting = [];
    for (const wait of all)
      if (error) wait.reject(error);
      else if (token) wait.resolve(token);
  };
  const ready = loadScript().then((api) => {
    if (removed) return null;
    container.replaceChildren();
    const id = api.render(container, {
      sitekey: import.meta.env.VITE_PUBLIC_TURNSTILE_SITE_KEY,
      execution: 'render',
      appearance: 'always',
      'refresh-expired': 'auto',
      size: fillingSize(container.clientWidth),
      // The app is light, whatever the system's scheme.
      theme: 'light',
      language: getLanguage() === 'pt' ? 'pt-br' : 'en',
      callback: (given) => {
        token = given;
        failed = false;
        spent = false;
        settle();
      },
      'error-callback': () => {
        token = null;
        failed = true;
        settle(new TurnstileFailure());
      },
      'expired-callback': () => {
        token = null;
      },
      'timeout-callback': () => {
        token = null;
        failed = true;
        settle(new TurnstileFailure());
      },
    });
    return { api, id };
  });
  ready.catch(() => {
    failed = true;
    settle(new TurnstileFailure());
  });
  /** Has the widget check again, when nothing else will give a pass. */
  const again = (shown: { api: TurnstileApi; id: string }) => {
    if (token || !(failed || spent)) return;
    failed = spent = false;
    shown.api.reset(shown.id);
  };
  return {
    async pass() {
      const shown = await ready;
      if (!shown) throw new TurnstileFailure();
      again(shown);
      const given =
        token ??
        (await new Promise<string>((resolve, reject) => {
          const timer = setTimeout(
            () => reject(new TurnstileFailure()),
            PASS_MS,
          );
          waiting.push({
            resolve: (value) => {
              clearTimeout(timer);
              resolve(value);
            },
            reject: (error) => {
              clearTimeout(timer);
              reject(error);
            },
          });
        }));
      // Each pass is good for one code.
      token = null;
      spent = true;
      return given;
    },
    renew() {
      if (!spent) return;
      void ready
        .then((shown) => {
          if (shown && !removed) again(shown);
        })
        .catch(() => undefined);
    },
    remove() {
      removed = true;
      settle(new TurnstileFailure());
      void ready.then((shown) => shown?.api.remove(shown.id)).catch(() => {});
    },
  };
}
