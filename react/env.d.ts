interface ImportMetaEnv {
  /** Whether this is the trial (docs/TESTING.md), set by astro.config.ts. */
  readonly TRIAL: boolean;
  /** Whether the browser specs may look into the map, as in development. */
  readonly TESTED: boolean;
}
/** The site's pages, by name (react/html/site-pages.ts). */
declare module 'virtual:site-pages' {
  const pages: Readonly<Record<string, string>>;
  export default pages;
}
/** The dialogs beside React's page (react/html/site-pages.ts). */
declare module 'virtual:dialogs/*' {
  const html: string;
  export default html;
}
declare module 'jsdom' {
  export class JSDOM {
    constructor(html: string, options?: { url: string });
    readonly window: Window & typeof globalThis;
  }
}
