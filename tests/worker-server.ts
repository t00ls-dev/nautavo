import { fileURLToPath } from 'node:url';

/** A web server of Playwright, as its `webServer` takes it. */
interface WorkerServer {
  /** The build it serves, a folder from the repository's root. */
  site: string;
  /** Where the Worker keeps its local state. */
  state: string;
  port: number;
  /** Builds `site` first, with these variables; else it is there already. */
  build?: Record<string, string>;
}
/**
 * The real Worker, `wrangler dev`, on a production build, for the checks that
 * need the site's own answers (worker.config.ts and measure.config.ts). It
 * runs without any secret of the machine (`--env-file`), and without them its
 * proxies answer 503: what a check leaves unmocked never reaches a service.
 */
export const workerServer = ({ site, state, port, build }: WorkerServer) => ({
  command: [
    ...(build ? [`npx astro build --outDir ${site}`] : []),
    `npx wrangler dev --local --assets ${site} --persist-to ${state} --env-file /dev/null --port ${port} --inspector-port ${port + 2} --show-interactive-dev-session=false --log-level warn`,
  ].join(' && '),
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  url: `http://127.0.0.1:${port}/plan`,
  // Never asks Cloudflare where this machine is: the region is a fixed one.
  env: {
    ...build,
    ASTRO_TELEMETRY_DISABLED: '1',
    CLOUDFLARE_CF_FETCH_ENABLED: 'false',
  },
  reuseExistingServer: false,
  timeout: 120000,
});
