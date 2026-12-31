import type { Area } from '../app-nav';
import {
  DEFAULT_LANGUAGE,
  getLanguage,
  languageQuery,
  otherParameters,
  pageQuery,
  withLanguage,
  type Language,
} from '../i18n';
import { areaOf } from './areas';
import { Store } from '../session/store';

/**
 * The part of the address React Router does not have: the route in the hash
 * and `?lang=`. The Router owns the path and the steps of the history. What
 * is written here keeps the state the Router left in the entry, and no
 * component reads a route from the Router's location, which does not know of
 * these changes.
 *
 * The entries of the route being edited share a random `visit`: Back and
 * Forward among them keep the route on screen, and only an entry of another
 * visit, a link's, is opened. The Router keeps its state in `usr`; the visit is
 * also at the top of the entry's state, where the versions before React Router
 * wrote it, so an entry that one of them left in a tab still opens as it did.
 */
interface Entry {
  visit?: unknown;
  usr?: { visit?: unknown } | null;
}
function entryVisit(): number | undefined {
  const entry = history.state as Entry | null;
  const visit = entry?.usr?.visit ?? entry?.visit;
  return typeof visit === 'number' ? visit : undefined;
}

class Address extends Store<{ hash: string }> {
  constructor() {
    super({ hash: location.hash }, { hash: '' });
  }
  private visit = entryVisit() ?? Math.random();
  /** The language the addresses name: the one shown, but where the words of
   * the page's own did not come as it opened. A reload then asks for them
   * again, instead of staying in the default one. */
  language: Language = DEFAULT_LANGUAGE;
  /** The state of an entry the Router adds. */
  get entry(): { visit: number } {
    return { visit: this.visit };
  }
  /** The address of an area in the page's HTML, which knows no device. */
  firstOf(area: Area): string {
    return `/${area}${languageQuery(getLanguage())}`;
  }
  /** The address of an area, or of a page of text, with the route. It opens in
   * `language` even with no route to say it (`pageQuery`), and what
   * else this one's query says, `others`, goes along. */
  of(
    area: Area,
    hash = this.snapshot().hash,
    others = otherParameters(location.search),
  ): string {
    return `/${area}${withLanguage(others, pageQuery(this.language))}${hash}`;
  }
  /**
   * Puts the route in the address shown and in the links to the others, or
   * writes them again in another language. What else the address says stays.
   */
  write(hash = this.snapshot().hash): void {
    this.show({ hash });
    history.replaceState(
      { ...(history.state as object | null), ...this.entry, usr: this.entry },
      '',
      this.of(areaOf(location.pathname), hash, location.search),
    );
  }
  /**
   * Follows the browser's own steps: `route` is the hash of the route on
   * screen, written in the entry come back to, and `open` takes a link's,
   * `back` if this page had opened it before.
   */
  follow(
    route: () => string,
    open: (hash: string, back: boolean) => void,
  ): void {
    let followed = false;
    let back = false;
    addEventListener('popstate', () => {
      const entry = entryVisit();
      followed = entry !== this.visit;
      back = entry !== undefined;
      if (followed) this.visit = entry ?? Math.random();
      else this.write(route());
    });
    // Comes next, when the hash changed too.
    addEventListener('hashchange', () => {
      if (followed) open(location.hash, back);
      followed = false;
    });
  }
}
export const address = new Address();
