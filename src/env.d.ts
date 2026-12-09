interface ImportMetaEnv {
  /** The published site address (src/site.ts), set by vite.config.ts. */
  readonly SITE_URL: string;
  /** The PostHog project key (src/analytics.ts), empty without one. */
  readonly VITE_PUBLIC_POSTHOG_KEY: string;
  /** Whether the page is made for an environment with accounts (wrangler.jsonc). */
  readonly ACCOUNTS: boolean;
  /** That environment's public Turnstile site key (src/turnstile.ts). */
  readonly VITE_PUBLIC_TURNSTILE_SITE_KEY: string;
}
