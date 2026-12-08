// The Cloudflare Worker behind nautavo.com (wrangler.jsonc). Static files are
// served without it: it runs for /api/* (assets.run_worker_first) and for
// paths no file matches, which get its 404. The account routes answer only
// where ACCOUNTS is on (AGENTS.md, Accounts); their code loads on demand.
// Runtime imports keep their extension: vite.config.ts loads this file.
import type { AccountEnv, ExecutionContext } from './account-env.ts';
import { REGION_PATH, regionAnswer, type RegionFields } from './region.ts';
import { SECURITY_HEADERS } from './security-headers.ts';

/** Answers carry a location or nothing; none may be kept by any cache. */
const NO_STORE = { 'Cache-Control': 'no-store' };
/** What the Worker serves is never a page to index (only prod pages are);
 * _headers does not reach it, so it sends the security headers itself. */
const HEADERS = { ...SECURITY_HEADERS, ...NO_STORE, 'X-Robots-Tag': 'noindex' };
/** Where the account routes live: Better Auth's and the account's own. */
const ACCOUNT_PREFIXES = ['/api/auth/', '/api/account/'];

/** `response` with the Worker's headers, its own cookies and type kept. */
function withHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(HEADERS)) headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(
    request: Request,
    env?: Partial<AccountEnv>,
    ctx?: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);
    if (
      env?.ACCOUNTS === 'on' &&
      ctx &&
      ACCOUNT_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
    ) {
      const { handleAccount } = await import('./account.ts');
      return withHeaders(await handleAccount(request, env as AccountEnv, ctx));
    }
    if (url.pathname === REGION_PATH) {
      // HEAD answers like GET without a body, as static files do.
      if (request.method !== 'GET' && request.method !== 'HEAD')
        return new Response(null, {
          status: 405,
          headers: { ...HEADERS, Allow: 'GET, HEAD' },
        });
      const answer = regionAnswer((request as { cf?: RegionFields }).cf);
      if (!answer) return new Response(null, { status: 204, headers: HEADERS });
      const response = Response.json(answer, { headers: HEADERS });
      return request.method === 'HEAD'
        ? new Response(null, response)
        : response;
    }
    return new Response('Not found', {
      status: 404,
      headers: { ...HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
    });
  },
};
