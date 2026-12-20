// Better Auth for the optional account (docs/ACCOUNTS.md): sign-in with
// a 6-digit email code only, on the environment's D1, made per request with
// that request's bindings.
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import type { AccountEnv, ExecutionContext } from './account-env.ts';
import { AUTH_PATH } from './account-format.ts';
import { isDevelopment } from './dev-mode.ts';
import { consume, forget, LIMITS } from './rate-limit.ts';

/** A session lasts 30 days, renewed once a day while used. */
const SESSION_DAYS = 30;
/** Deleting the account needs a sign-in of the last 15 minutes. */
const FRESH_SECONDS = 15 * 60;
/** A code lasts 10 minutes and allows 3 tries; a new one replaces it. */
const CODE = { length: 6, seconds: 10 * 60, attempts: 3 } as const;

/** The rate-limit keys of an address, deleted with its account. */
export const emailKeys = (email: string) => [`code-email:${email}`];
/** The rate-limit key of an account's sync, deleted with it. */
export const syncKey = (account: string) => `sync:${account}`;
/** The rate-limit key of an account's export, deleted with it. */
export const exportKey = (account: string) => `export:${account}`;

/**
 * Better Auth for one request; a code to send is handed to `outbox`, so the
 * caller can say when its email fails (Better Auth swallows that error).
 */
export function createAuth(
  env: AccountEnv,
  ctx: ExecutionContext,
  outbox: (email: string, code: string) => void = () => undefined,
) {
  return betterAuth({
    appName: 'Nautavo',
    baseURL: env.AUTH_URL,
    basePath: AUTH_PATH,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.AUTH_URL],
    database: env.DB,
    telemetry: { enabled: false },
    session: {
      expiresIn: SESSION_DAYS * 24 * 60 * 60,
      updateAge: 24 * 60 * 60,
      freshAge: FRESH_SECONDS,
    },
    user: {
      deleteUser: {
        enabled: true,
        // Sessions and synced entries go with the user, by their foreign
        // keys; what Better Auth does not know of goes here: codes still
        // waiting and limit rows.
        afterDelete: async (user) => {
          // The plugin names a code `<type>-otp-<address>`; the address is
          // compared exactly, since LIKE would read its `_` and `%` as
          // wildcards and could match another address's code.
          await env.DB.prepare(
            "DELETE FROM verification WHERE substr(identifier, -length('-otp-' || ?1)) = '-otp-' || ?1",
          )
            .bind(user.email)
            .run();
          await forget(env.DB, env.RATE_LIMIT_KEY, [
            ...emailKeys(user.email),
            syncKey(user.id),
            exportKey(user.id),
          ]);
        },
      },
    },
    databaseHooks: {
      // Sessions keep neither the IP address nor the browser.
      session: {
        create: {
          before: async (session) => ({
            data: { ...session, ipAddress: null, userAgent: null },
          }),
        },
      },
    },
    rateLimit: {
      // The development mode has no request limit (docs/HOSTING.md).
      enabled: !isDevelopment(env.ENV),
      // Asked on every page with an account: counting it would write to D1
      // on each visit.
      customRules: { '/get-session': false },
      customStorage: {
        consume: (key, rule) =>
          consume(env.DB, env.RATE_LIMIT_KEY, `auth:${key}`, rule),
      },
    },
    advanced: {
      // Made per request, it would introspect D1 on each one; the schema is
      // the migration's, checked against Better Auth's by tests.
      database: { validateSchema: false },
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
      // The session goes only with requests to the Worker, never with the
      // pages and assets of the site.
      defaultCookieAttributes: { path: '/api' },
      // Better Auth's own upkeep runs after the answer.
      backgroundTasks: { handler: (task) => ctx.waitUntil(task) },
    },
    plugins: [
      emailOTP({
        otpLength: CODE.length,
        expiresIn: CODE.seconds,
        allowedAttempts: CODE.attempts,
        storeOTP: 'hashed',
        // Each of the plugin's paths, per connection; codes sent have their
        // own, stricter limits in src/account.ts.
        rateLimit: LIMITS.signInIp,
        // The code goes to the request's outbox; src/account.ts sends it.
        sendVerificationOTP: async ({ email, otp }) => outbox(email, otp),
      }),
    ],
  });
}
