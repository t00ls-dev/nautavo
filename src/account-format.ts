// What the browser and the Worker share of the optional account
// (docs/ACCOUNTS.md): where its routes answer, Turnstile's script and
// the header of its token, so the page's code never loads the Worker's.

/** Where Better Auth answers; the Worker routes every path under it there. */
export const AUTH_PATH = '/api/auth';
/** The account's own routes beside Better Auth's. */
export const ACCOUNT_PATH = '/api/account';
/** The export of everything the account holds. */
export const EXPORT_PATH = `${ACCOUNT_PATH}/export`;
/** The account's deletion, with the authorization a confirmed code gives. */
export const DELETION_PATH = `${ACCOUNT_PATH}/deletion`;
/** The deletion's code: sent to the account's address, then confirmed. */
export const DELETION_CODE_PATH = `${DELETION_PATH}/code`;
export const DELETION_CONFIRM_PATH = `${DELETION_PATH}/confirm`;
/** The final step's refusal: no authorization, spent or expired. */
export const DELETION_EXPIRED = 'DELETION_EXPIRED';
/** The header that carries the Turnstile token, as Better Auth names it. */
export const TURNSTILE_HEADER = 'x-captcha-response';
/** The header of a sign-in code sent: the seconds until another may go to the
 * same address; absent where there is no such wait (the development mode). */
export const CODE_WAIT_HEADER = 'X-Code-Wait';
/** Why a code was refused during that wait, as Better Auth gives its codes;
 * `Retry-After` has the seconds left. */
export const CODE_WAIT = 'CODE_WAIT';
/** Turnstile's script, which the page loads on demand (src/turnstile.ts). */
export const TURNSTILE_SCRIPT =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
