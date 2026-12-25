import { afterEach, expect, it, vi } from 'vitest';
import { openMeteoUsage } from '../src/open-meteo-budget';
import { json, request } from '../src/http';
import { serviceRecord, type ServiceId } from '../src/service-status';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Sends one request named for `service`, answered by `answer`. */
async function send(
  service: ServiceId,
  answer: () => Promise<Response>,
  options: { answers?: number[]; signal?: AbortSignal } = {},
) {
  vi.stubGlobal('fetch', vi.fn(answer));
  const before = serviceRecord(service).requests;
  await request('https://example.org/', 1000, { service, ...options }).catch(
    () => undefined,
  );
  return {
    record: serviceRecord(service),
    sent: serviceRecord(service).requests - before,
  };
}

it('counts each request of a service and keeps its last result (#51)', async () => {
  const first = await send('osrm', async () => new Response('{}'));
  expect(first.sent).toBe(1);
  let { record } = first;
  expect(record).toMatchObject({ outcome: 'ok' });
  ({ record } = await send(
    'osrm',
    async () => new Response('', { status: 502 }),
  ));
  expect(record).toMatchObject({ outcome: 'error', status: 502 });
  ({ record } = await send(
    'osrm',
    async () => new Response('', { status: 429 }),
  ));
  expect(record).toMatchObject({ outcome: 'limit', status: 429 });
  // A status the caller reads as an answer, such as a track that cannot be
  // matched, is not a failure.
  ({ record } = await send(
    'osrm',
    async () => new Response('', { status: 400 }),
    {
      answers: [400],
    },
  ));
  expect(record).toMatchObject({ outcome: 'ok' });
  expect(record.status).toBeUndefined();
});

it('tells a refused request from a failing service, with the reason it gave', async () => {
  const ask = async (status: number, body: string) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(body, { status })),
    );
    await expect(json('https://example.org/', 'valhalla')).rejects.toThrow();
    return serviceRecord('valhalla');
  };
  expect(await ask(400, '{"error_code":171}')).toMatchObject({
    outcome: 'refused',
    reason: 'No road near a point',
  });
  expect((await ask(400, '{"code":"NoRoute"}')).reason).toBe(
    'No route between the points',
  );
  // A reason not known, or a body that is not JSON, shows the status.
  for (const body of ['{"error_code":1}', 'null', '<html>']) {
    const record = await ask(400, body);
    expect(record).toMatchObject({ outcome: 'refused', status: 400 });
    expect(record.reason).toBeUndefined();
  }
  expect((await ask(503, '{"error_code":171}')).outcome).toBe('error');
});

it('tells offline from a failure and leaves a request the page cancelled out', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  let { record } = await send('photon', () =>
    Promise.reject(new TypeError('x')),
  );
  expect(record.outcome).toBe('offline');
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  ({ record } = await send('photon', () => Promise.reject(new TypeError('x'))));
  expect(record.outcome).toBe('error');
  const at = record.at;
  const controller = new AbortController();
  controller.abort();
  const cancelled = await send(
    'photon',
    () => Promise.reject(new DOMException('Cancelled', 'AbortError')),
    { signal: controller.signal },
  );
  expect(cancelled.sent).toBe(1);
  expect(cancelled.record).toMatchObject({ outcome: 'error', at });
});

it('shows only the Open-Meteo windows a page can reach', () => {
  expect(openMeteoUsage().map(({ label, limit }) => [label, limit])).toEqual([
    ['Minute', 599],
    ['Hour', 4999],
  ]);
});
