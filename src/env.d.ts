interface ImportMetaEnv {
  /** The published site address (src/site.ts), set by vite.config.ts. */
  readonly SITE_URL: string;
  /** The PostHog project key (src/analytics.ts), empty without one. */
  readonly VITE_PUBLIC_POSTHOG_KEY: string;
  /** Whether the page is made for the Wrangler profile `preview`, in the
   * development mode (src/dev-mode.ts). */
  readonly PREVIEW: boolean;
  /** `on` for a page served behind Cloudflare Access (wrangler.jsonc). */
  readonly BEHIND_ACCESS: 'on' | '';
  /** The development build's ID (vite.config.ts), empty in production. */
  readonly BUILD_ID: string;
  /** Whether the page is made for an environment with accounts (wrangler.jsonc). */
  readonly ACCOUNTS: boolean;
  /** That environment's public Turnstile site key (src/turnstile.ts). */
  readonly VITE_PUBLIC_TURNSTILE_SITE_KEY: string;
}

// Single-file components, for the tools that read TypeScript alone (the
// linter's type checker); `vue-tsc` reads each component itself.
declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent;
  export default component;
}
