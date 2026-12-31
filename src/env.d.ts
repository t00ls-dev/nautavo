interface ImportMetaEnv {
  /** The published site address (src/site.ts), set by config/profile.ts. */
  readonly SITE_URL: string;
  /** The PostHog project key (src/analytics.ts), empty without one. */
  readonly VITE_PUBLIC_POSTHOG_KEY: string;
  /** Whether the page is made for the Wrangler profile `preview`, in the
   * development mode (src/dev-mode.ts). */
  readonly PREVIEW: boolean;
  /** `on` for a page served behind Cloudflare Access (wrangler.jsonc). */
  readonly BEHIND_ACCESS: 'on' | '';
  /** The development build's ID (config/profile.ts), empty in production. */
  readonly BUILD_ID: string;
  /** Whether the page is made for an environment with accounts (wrangler.jsonc). */
  readonly ACCOUNTS: boolean;
  /** That environment's public Turnstile site key (src/turnstile.ts). */
  readonly VITE_PUBLIC_TURNSTILE_SITE_KEY: string;
  /** The comment that stamps a page with its headers (src/security-headers.ts). */
  readonly HEADERS_STAMP: string;
  /** Whether the browser specs may look into the map and the app. */
  readonly TESTED: boolean;
  /** The address of the app's page's own script (src/app/first.ts). */
  readonly FIRST_SCRIPT: string;
  /** The address of the other pages' own (src/text-first.ts). */
  readonly TEXT_SCRIPT: string;
}
declare module 'jsdom' {
  export class JSDOM {
    constructor(html: string, options?: { url: string });
    readonly window: Window & typeof globalThis;
  }
}
