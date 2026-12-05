interface ImportMetaEnv {
  /** The published site address (src/site.ts), set by vite.config.ts. */
  readonly SITE_URL: string;
  /** The PostHog project key (src/analytics.ts), empty without one. */
  readonly VITE_PUBLIC_POSTHOG_KEY: string;
}
