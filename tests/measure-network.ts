import { execFileSync } from 'node:child_process';
import { createHash, X509Certificate } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createSecureServer, type Http2ServerResponse } from 'node:http2';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { constants, zstdCompressSync } from 'node:zlib';
import type { Coord } from '../src/core';
import { REGION_PATH } from '../src/region';
import { OSRM_PATH, VALHALLA_PATH } from '../src/routing-proxy-format';
import { osrmAnswer, parisRegion, valhallaAnswer } from './app-helpers';
import { BASEMAP_STYLE } from './map-helpers';
import type { MeasuredSite } from './measure.config';
import { weatherResponse } from './weather-fixture';

// The network of the measured visits (measure.ts), all of it on this machine.
// A browser that intercepts its own requests, as Playwright's `route` does,
// no longer keeps them in its cache, so here the browser takes every host to
// one server, which answers as the site or as the service asked.

/** The road of COAST_LOOP, made up: as long an answer as a router's. */
const ROAD: Coord[] = Array.from({ length: 1500 }, (_, i) => [
  Number((-22.93 - i / 40_000 + Math.sin(i / 25) / 300).toFixed(6)),
  Number((-43.24 + i / 20_000 + Math.cos(i / 40) / 300).toFixed(6)),
]);
const ROUTER = { road: ROAD, distance: 96_000, duration: 14_400 };

interface Answer {
  status: number;
  headers: Record<string, string>;
  body: Buffer;
  /** The body's length before it is encoded. */
  size: number;
}
const json = (value: unknown): Answer => {
  const body = Buffer.from(JSON.stringify(value));
  return {
    status: 200,
    headers: {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
    },
    body,
    size: body.length,
  };
};
const nothing: Answer = {
  status: 204,
  headers: { 'access-control-allow-origin': '*' },
  body: Buffer.alloc(0),
  size: 0,
};
/** The place every search finds. */
export const FOUND_PLACE = 'Made-up lighthouse';
/** What a service answers: the site's proxies, the forecast and the map. */
function service(url: URL): Answer {
  const { host, pathname } = url;
  if (pathname === REGION_PATH) return json(parisRegion);
  if (pathname.startsWith(OSRM_PATH)) return json(osrmAnswer(url.href, ROUTER));
  if (pathname.startsWith(VALHALLA_PATH))
    return json(valhallaAnswer(url.href, ROUTER));
  if (host === 'photon.komoot.io')
    return json({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [2.35, 48.86] },
          properties: { name: FOUND_PLACE, city: 'Paris', country: 'France' },
        },
      ],
    });
  if (host === 'api.open-meteo.com') return json(weatherResponse(url));
  if (host === 'tiles.openfreemap.org' && pathname.startsWith('/styles/'))
    return json(BASEMAP_STYLE);
  return nothing;
}

/** Not of the answer itself: the connection's, or made here again. */
const NOT_KEPT =
  /^(connection|keep-alive|transfer-encoding|content-(length|encoding)|date)$/;
/** The types Cloudflare compresses, of those the site has. */
const COMPRESSED =
  /^(text\/|application\/(javascript|json|manifest\+json|xml)|image\/svg\+xml)/;
/**
 * The answer of the site's Worker on `port`, encoded as Cloudflare sends it to
 * a browser that takes zstd: at its level 3, and as it is with `no-transform`,
 * which the site's pages have (read on nautavo.com on 2026-12-22).
 */
async function fromWorker(port: number, address: string): Promise<Answer> {
  const answer = await fetch(`http://127.0.0.1:${port}${address}`, {
    redirect: 'manual',
    headers: { 'accept-encoding': 'identity' },
  });
  const headers = Object.fromEntries(
    [...answer.headers].filter(([name]) => !NOT_KEPT.test(name)),
  );
  let body = Buffer.from(await answer.arrayBuffer());
  const size = body.length;
  if (
    size &&
    COMPRESSED.test(headers['content-type'] ?? '') &&
    !headers['cache-control']?.includes('no-transform')
  ) {
    body = zstdCompressSync(body, {
      params: { [constants.ZSTD_c_compressionLevel]: 3 },
    });
    headers['content-encoding'] = 'zstd';
  }
  return { status: answer.status, headers, body, size };
}

/** An answer the browser received whole. */
export interface Sent {
  /** The measured site's name; none for a service, the proxies included. */
  site: string | undefined;
  path: string;
  status: number;
  type: string;
  /** Of its body, as sent. The headers add some 100 to 200 bytes. */
  bytes: number;
  /** Of its body, once decoded. */
  size: number;
}
/** The made-up host of a measured site. */
export const hostOf = (name: string) => `${name}.nautavo.test`;

/**
 * Starts the server of every host. The Worker is asked for each file once, so
 * the visits that count wait for no more than this server's memory.
 */
export async function startNetwork(sites: readonly MeasuredSite[]) {
  const folder = await mkdtemp(path.join(tmpdir(), 'nautavo-measure-'));
  const [key, cert] = ['key.pem', 'cert.pem'].map((f) => path.join(folder, f));
  // A certificate for this run alone, which only its browsers trust.
  execFileSync(
    'openssl',
    `req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 2 -subj /CN=nautavo.test -keyout ${key} -out ${cert}`.split(
      ' ',
    ),
    { stdio: 'ignore' },
  );
  const tls = { key: await readFile(key), cert: await readFile(cert) };
  await rm(folder, { recursive: true });
  const sent: Sent[] = [];
  let last = Date.now();
  const kept = new Map<string, Promise<Answer>>();
  /** What is on its way, once the server itself is as slow as a network. */
  let line:
    { response: Http2ServerResponse; body: Buffer; at: number }[] | null = null;
  let latency = 0;
  let pace: ReturnType<typeof setInterval> | undefined;
  const server = createSecureServer(tls, (request, response) => {
    const url = new URL(request.url, `https://${request.authority}`);
    const address = url.pathname + url.search;
    // The site's proxies (/api/) answer as the services behind them.
    const site = address.startsWith('/api/')
      ? undefined
      : sites.find(({ name }) => url.host === hostOf(name));
    const answer =
      kept.get(url.href) ??
      (site ? fromWorker(site.port, address) : Promise.resolve(service(url)));
    if (site) kept.set(url.href, answer);
    void answer.then(({ status, headers, body, size }) => {
      const { etag } = headers;
      const same = !!etag && request.headers['if-none-match'] === etag;
      response.stream.on('close', () => {
        last = Date.now();
        if (response.stream.rstCode === 0)
          sent.push({
            site: site?.name,
            path: address,
            status: same ? 304 : status,
            type: headers['content-type'] ?? '',
            bytes: same ? 0 : body.length,
            size: same ? 0 : size,
          });
      });
      const send = () => {
        response.writeHead(same ? 304 : status, headers);
        if (same || !line) response.end(same ? '' : body);
        else line.push({ response, body, at: 0 });
      };
      if (line) setTimeout(send, latency);
      else send();
    });
  });
  await new Promise<void>((ready) =>
    server.listen(0, '127.0.0.1', () => ready()),
  );
  const { port } = server.address() as AddressInfo;
  const key256 = createHash('sha256')
    .update(
      new X509Certificate(tls.cert).publicKey.export({
        type: 'spki',
        format: 'der',
      }),
    )
    .digest('base64');
  return {
    /** What makes a browser take every host here. */
    args: [
      `--host-resolver-rules=MAP * 127.0.0.1:${port}`,
      `--ignore-certificate-errors-spki-list=${key256}`,
    ],
    /** What it sent since this was last asked. */
    taken: () => sent.splice(0),
    /** For how long it has sent nothing, in milliseconds. */
    still: () => Date.now() - last,
    /**
     * From here on it answers as over a network with those limits, a packet of
     * each answer at a time. What the browser's own emulation does, but for
     * one thing: that lets in at once all that is on its way as it changes, so
     * no connection can be lost with it.
     */
    slow: (limits: { latency: number; downloadThroughput: number }) => {
      line = [];
      ({ latency } = limits);
      let then = performance.now();
      let owed = 0;
      pace = setInterval(() => {
        const now = performance.now();
        owed += ((now - then) * limits.downloadThroughput) / 1000;
        then = now;
        if (!line!.length) owed = 0;
        while (line!.length && owed > 0) {
          const next = line!.shift()!;
          const packet = next.body.subarray(next.at, next.at + 1400);
          next.at += packet.length;
          owed -= packet.length;
          if (next.at < next.body.length) {
            next.response.write(packet);
            line!.push(next);
          } else next.response.end(packet);
        }
      }, 2);
    },
    /** Nothing more comes of what was asked for, nor of what will be. */
    cut: () => {
      clearInterval(pace);
      line ??= [];
      latency = 2 ** 30;
    },
    /** Back to answering at once. */
    whole: () => {
      clearInterval(pace);
      line = null;
      latency = 0;
    },
    stop: () => server.close(),
  };
}
