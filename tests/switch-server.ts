import { createServer } from 'node:http';
import { previewBase } from './app-helpers';

/** What the site answered, and by which of its versions. */
interface Answered<Version extends string> {
  version: Version;
  path: string;
  status: number;
  type: string;
  cache: string;
}

/** Of one connection alone, or made here again. */
const NOT_PASSED =
  /^(connection|keep-alive|transfer-encoding|content-(length|encoding)|host)$/;
const passed = (headers: Iterable<[string, string]>) =>
  Object.fromEntries([...headers].filter(([name]) => !NOT_PASSED.test(name)));

/**
 * One address, `previewBase`, that the Worker of each version answers, as
 * nautavo.com before and after a deployment. As there, only the files of the
 * version now served are there. All is noted in `log`.
 */
export async function startSite<Version extends string>(
  versions: Record<Version, { port: number }>,
  first: Version,
) {
  let version = () => first;
  const log: Answered<Version>[] = [];
  const server = createServer((request, response) => {
    const by = version();
    const path = request.url!;
    void (async () => {
      const answer = await fetch(
        `http://127.0.0.1:${versions[by].port}${path}`,
        {
          method: request.method!,
          redirect: 'manual',
          headers: passed(
            Object.entries(request.headers as Record<string, string>),
          ),
        },
      );
      const headers = passed(answer.headers);
      log.push({
        version: by,
        path,
        status: answer.status,
        type: headers['content-type'] ?? '',
        cache: headers['cache-control'] ?? '',
      });
      response.writeHead(answer.status, headers);
      response.end(Buffer.from(await answer.arrayBuffer()));
    })().catch(() => response.destroy());
  });
  await new Promise<void>((ready) =>
    server.listen(Number(new URL(previewBase).port), '127.0.0.1', ready),
  );
  return {
    log,
    /** Answers with `next` from now on, or with what it says of each request. */
    serve: (next: Version | (() => Version)) =>
      void (version = typeof next === 'function' ? next : () => next),
    stop: () =>
      new Promise((done) => {
        server.close(done);
        server.closeAllConnections();
      }),
  };
}
