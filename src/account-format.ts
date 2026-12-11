// What the browser and the Worker share of the optional account
// (docs/agents/ACCOUNTS.md): where its routes answer, Turnstile's script and
// the header of its token, so the page's code never loads the Worker's.

/** Where Better Auth answers; the Worker routes every path under it there. */
export const AUTH_PATH = '/api/auth';
/** The account's own routes beside Better Auth's. */
export const ACCOUNT_PATH = '/api/account';
/** The export of everything the account holds. */
export const EXPORT_PATH = `${ACCOUNT_PATH}/export`;
/** The header that carries the Turnstile token, as Better Auth names it. */
export const TURNSTILE_HEADER = 'x-captcha-response';
/** Turnstile's script, which the page loads on demand (src/turnstile.ts). */
export const TURNSTILE_SCRIPT =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
