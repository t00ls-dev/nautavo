// What the Worker's account routes need (wrangler.jsonc, AGENTS.md, Hosting
// and publication): bindings, variables and secrets of each environment.
import type {
  D1Database,
  ExecutionContext,
  R2Bucket,
} from '@cloudflare/workers-types/index.ts';

export interface AccountEnv {
  /** `on` where accounts are open (dev); prod keeps them off until launch. */
  ACCOUNTS?: string;
  /** Accounts and the sync index. */
  DB: D1Database;
  /** Synced content, under `user/{id}/`. */
  CONTENT: R2Bucket;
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
