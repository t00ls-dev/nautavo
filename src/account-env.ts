// What the Worker's account routes need (wrangler.jsonc,
// docs/HOSTING.md): bindings, variables and secrets of each environment.
import type {
  D1Database,
  ExecutionContext,
} from '@cloudflare/workers-types/index.ts';

export interface AccountEnv {
  /** `dev` for the development mode (src/dev-mode.ts); anything else is
   * production. */
  ENV?: string;
  /** `on` where accounts are open (prod since the launch, the preview, dev). */
  ACCOUNTS?: string;
  /** Accounts and, with sync, the synced entries, compressed. */
  DB: D1Database;
  /** The site's origin in this environment, the only one trusted. */
  AUTH_URL: string;
  /** Sender of the sign-in codes, on the sending subdomain. */
  EMAIL_FROM: string;
  BETTER_AUTH_SECRET: string;
  RESEND_API_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  /** Key of the HMAC that names rate-limit rows, so none holds an address. */
  RATE_LIMIT_KEY: string;
}
export type { ExecutionContext };
