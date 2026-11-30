import {
  countRequest,
  reportFailure,
  reportResponse,
  type ServiceId,
} from './service-status';
export const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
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
 * Every external request omits credentials and has a deadline. Routing and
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
  } = {},
): Promise<Response> {
  const deadline = AbortSignal.timeout(timeoutMs);
  const { service } = options;
  if (service) countRequest(service);
  const sent = fetch(url, {
    credentials: 'omit',
    ...(options.body !== undefined
      ? {
          method: 'POST',
          body: options.body,
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        }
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
/** A server answer that was not a success, said in plain words (#210). */
export class ServerError extends Error {
  constructor(readonly status: number) {
    super('The server did not answer correctly.');
    this.name = 'ServerError';
  }
}
export async function json(url: string, service: ServiceId): Promise<unknown> {
  const r = await request(url, 30000, { sendOrigin: true, service });
  if (!r.ok) throw new ServerError(r.status);
  return r.json();
}
