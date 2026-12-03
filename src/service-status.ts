/**
 * Service diagnostics (#51): the last result of each external service this
 * page used and how many requests it sent, in page memory only. Nothing here
 * is stored, put in links or sent; the counts are this page's own, while the
 * servers' limits apply to the whole network address.
 */

/** Every external service the page asks, by what it is called in Settings. */
export type ServiceId =
  | 'valhalla'
  | 'osrm'
  | 'photon'
  | 'nominatim'
  | 'open-meteo'
  | 'openfreemap'
  | 'terrain'
  | 'eox';

/**
 * The last result: answered, refused (the service works and answered HTTP 400
 * to what it was asked, such as a point with no road near), failed (with the
 * HTTP status when there was one), over its usage limit (until when, if
 * known) or not sent because the device was offline.
 */
export type ServiceOutcome = 'ok' | 'refused' | 'error' | 'limit' | 'offline';
const STATUS_OUTCOMES: Partial<Record<number, ServiceOutcome>> = {
  400: 'refused',
  429: 'limit',
};

export interface ServiceRecord {
  requests: number;
  outcome?: ServiceOutcome;
  /** When the last result came, in milliseconds. */
  at?: number;
  status?: number;
  /** Why it was refused, in words, when the service said so. */
  reason?: string;
  /** When a usage limit frees up, in milliseconds. */
  until?: number;
}

/** Which router made the last route, and whether it was the fallback. */
export interface LastRoute {
  router: 'valhalla' | 'osrm';
  fallback: boolean;
}

const records = new Map<ServiceId, ServiceRecord>();
let lastRoute: LastRoute | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function record(id: ServiceId): ServiceRecord {
  let entry = records.get(id);
  if (!entry) records.set(id, (entry = { requests: 0 }));
  return entry;
}

/** One more request sent to `id`. */
export function countRequest(id: ServiceId): void {
  record(id).requests++;
  notify();
}

/** The result of a request to `id`; a usage limit may say when it frees up. */
export function reportResult(
  id: ServiceId,
  outcome: ServiceOutcome,
  details: Pick<ServiceRecord, 'status' | 'until' | 'reason'> = {},
): void {
  records.set(id, {
    requests: record(id).requests,
    outcome,
    at: Date.now(),
    ...details,
  });
  notify();
}

/** The outcome of a request that threw: offline, or a failure. */
export function reportFailure(id: ServiceId): void {
  reportResult(id, navigator.onLine ? 'error' : 'offline');
}

/**
 * The outcome of an HTTP answer: a success (or a status the caller reads as
 * a valid answer, such as a trace the matcher cannot place), a refusal,
 * the usage limit or an error.
 */
export function reportResponse(
  id: ServiceId,
  response: Response,
  answers: readonly number[] = [],
): void {
  if (response.ok || answers.includes(response.status)) reportResult(id, 'ok');
  else
    reportResult(id, STATUS_OUTCOMES[response.status] ?? 'error', {
      status: response.status,
    });
}

export function reportRoute(route: LastRoute): void {
  lastRoute = route;
  notify();
}

export function serviceRecord(id: ServiceId): ServiceRecord {
  return { ...record(id) };
}

export function lastRouteSource(): LastRoute | null {
  return lastRoute;
}

/** Calls `listener` after every change; returns a function that stops it. */
export function onServiceChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
