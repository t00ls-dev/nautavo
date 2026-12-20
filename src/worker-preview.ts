// The Worker of the Wrangler profile `preview` (its `main` in wrangler.jsonc):
// the site's, in the development mode (src/dev-mode.ts). prod and the top
// level run src/worker.ts, which has no way into that mode.
// Runtime imports keep their extension, as in src/worker.ts.
import { inDevelopment } from './dev-mode.ts';
import worker from './worker.ts';

export default {
  ...worker,
  fetch: ((request, env, ctx) =>
    worker.fetch(
      request,
      env && inDevelopment(env),
      ctx,
    )) as typeof worker.fetch,
};
export { ServicePace } from './service-pace.ts';
