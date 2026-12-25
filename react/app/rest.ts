import { Store } from '../session/store';

type Parts = typeof import('./parts/rest');
const importParts = () => import('./parts/rest');
interface RestView {
  parts: Parts | null;
  failed: boolean;
  /** All of it is wanted at once, and not each area as the page is idle. */
  wanted: boolean;
}

/**
 * What the other areas show, which works without a connection and Plan does
 * without as it opens. One file, which the page
 * asks for while the app's own come (react/html/first.ts), or needs before it
 * shows, where it opens on such an area.
 */
class Rest extends Store<RestView> {
  private loading: Promise<Parts> | null = null;
  constructor() {
    super({ parts: null, failed: false, wanted: false });
  }
  /** Loads it once; one that failed is asked for again. */
  load(): Promise<Parts> {
    return (this.loading ??= importParts().then(
      (parts) => {
        this.show({ parts, failed: false });
        return parts;
      },
      (error: unknown) => {
        this.loading = null;
        this.show({ failed: true });
        throw error;
      },
    ));
  }
  /** Loads it and has every area drawn, for what is wired to one of them. */
  all(): Promise<Parts> {
    this.show({ wanted: true });
    return this.load();
  }
}
export const rest = new Rest();
