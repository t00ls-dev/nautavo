import {
  countRequest,
  reportFailure,
  reportResponse,
  reportResult,
  type ServiceId,
} from './service-status';
/** Waits `ms`, or less when `signal` is aborted meanwhile. */
export const pause = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener('abort', done, { once: true });
  });
export class RequestQueue {
  private tail: Promise<unknown> = Promise.resolve();
  private last = 0;
  constructor(private interval = 1200) {}
  run<T>(
    fn: () => Promise<T>,
    isCurrent: () => boolean = () => true,
  ): Promise<T> {
    const task = this.tail
      .catch(() => undefined)
      .then(async () => {
        if (!isCurrent()) throw new DOMException('Cancelled', 'AbortError');
        await pause(Math.max(0, this.interval - (Date.now() - this.last)));
        if (!isCurrent()) throw new DOMException('Cancelled', 'AbortError');
        this.last = Date.now();
        return fn();
      });
    this.tail = task;
    return task;
  }
}
/**
 * Every external request omits credentials and has a deadline; only the
 * account's own routes on this site (`session`) carry its cookie. Routing and
 * Nominatim receive the page origin as referrer, which the Nominatim usage
 * policy asks applications to provide; other providers receive no referrer.
 * A request naming its `service` is counted, with its result, for the
 * service diagnostics in Settings (#51); one the page cancels is not a result.
 */
export function request(
  url: string | URL,
  timeoutMs: number,
  options: {
    signal?: AbortSignal;
    sendOrigin?: boolean;
    noStore?: boolean;
    /** A JSON body sent with POST (as text/plain, so no preflight is needed). */
    body?: string;
    service?: ServiceId;
    /** Error statuses that are a valid answer for this request. */
    answers?: readonly number[];
    /** Sends the account's session cookie: the site's own /api only. */
    session?: boolean;
    /** Headers of the site's own /api only, such as the account's JSON. */
    headers?: Record<string, string>;
  } = {},
): Promise<Response> {
  const deadline = AbortSignal.timeout(timeoutMs);
  const { service } = options;
  if (service) countRequest(service);
  const sent = fetch(url, {
    credentials: options.session ? 'same-origin' : 'omit',
    ...(options.body !== undefined
      ? {
          method: 'POST',
          body: options.body,
          headers: {
            'Content-Type': 'text/plain;charset=UTF-8',
            ...options.headers,
          },
        }
      : options.headers
        ? { headers: options.headers }
        : {}),
    referrerPolicy: options.sendOrigin
      ? 'strict-origin-when-cross-origin'
      : 'no-referrer',
    ...(options.noStore ? { cache: 'no-store' as const } : {}),
    signal: options.signal
      ? AbortSignal.any([options.signal, deadline])
      : deadline,
  });
  if (!service) return sent;
  return sent.then(
    (response) => {
      reportResponse(service, response, options.answers);
      return response;
    },
    (error: unknown) => {
      if (!options.signal?.aborted) reportFailure(service);
      throw error;
    },
  );
}
/**
 * Whether an answer of the site's own Worker is a failure of the Worker or
 * of Cloudflare's platform rather than of the service behind it: its 500 or
 * 503, or an error that is not the Worker's JSON, such as Cloudflare's page
 * for error 1027 (the plan's daily requests spent) or a route it lacks.
 */
export function workerFailed(response: Response): boolean {
  if (response.status === 500 || response.status === 503) return true;
  return (
    !response.ok &&
    !(response.headers.get('Content-Type') ?? '').includes('application/json')
  );
}
/** A server answer that was not a success, said in plain words (#210). */
export class ServerError extends Error {
  constructor(readonly status: number) {
    super('The server did not answer correctly.');
    this.name = 'ServerError';
  }
}
/** Why a router refused a route: Valhalla's error codes and OSRM's. */
const REFUSALS: Partial<Record<string, string>> = {
  154: 'Route too long',
  171: 'No road near a point',
  442: 'No route between the points',
  NoSegment: 'No road near a point',
  NoRoute: 'No route between the points',
};
async function refusal(response: Response): Promise<string | undefined> {
  const body = (await response.json().catch(() => undefined)) as
    { error_code?: unknown; code?: unknown } | null | undefined;
  return REFUSALS[String(body?.error_code ?? body?.code)];
}
export async function json(
  url: string,
  service: ServiceId,
  signal?: AbortSignal,
): Promise<unknown> {
  const r = await request(url, 30000, {
    sendOrigin: true,
    service,
    ...(signal ? { signal } : {}),
  });
  if (!r.ok) {
    const reason = r.status === 400 ? await refusal(r) : undefined;
    if (reason) reportResult(service, 'refused', { status: r.status, reason });
    throw new ServerError(r.status);
  }
  return r.json();
}
