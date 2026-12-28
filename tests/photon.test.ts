import { afterEach, expect, it, vi } from 'vitest';
import { setDevicePosition } from '../src/location';
import { photonSearch, defaultPhotonUrl } from '../src/search';
afterEach(() => {
  setDevicePosition(null);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it('caches suggestions by query and coarse bias and aborts obsolete queued searches', async () => {
  vi.useFakeTimers();
  const fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      features: [
        {
          properties: { name: 'Lisboa', country: 'Portugal' },
          geometry: { type: 'Point', coordinates: [-9.14, 38.72] },
        },
      ],
    }),
  });
  vi.stubGlobal('fetch', fetch);
  const first = photonSearch(
    'Lisboa',
    defaultPhotonUrl,
    [38.712345, -9.123456],
    new AbortController().signal,
  );
  await vi.runAllTimersAsync();
  const results = await first;
  expect(results[0].lat).toBe('38.72');
  const [url, options] = fetch.mock.calls[0] as [URL, RequestInit];
  expect(String(url)).toContain('lat=38.7');
  expect(String(url)).not.toContain('38.712345');
  expect(options.credentials).toBe('omit');
  expect(
    await photonSearch(
      'Lisboa',
      defaultPhotonUrl,
      [38.712345, -9.123456],
      new AbortController().signal,
    ),
  ).toEqual(results);
  expect(fetch).toHaveBeenCalledTimes(1);
  const controller = new AbortController();
  const obsolete = photonSearch(
    'Old',
    defaultPhotonUrl,
    [0, 0],
    controller.signal,
  );
  const assertion = expect(obsolete).rejects.toMatchObject({
    name: 'AbortError',
  });
  controller.abort();
  await vi.runAllTimersAsync();
  await assertion;
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('lists an address that has no name of its own, by its street and number', async () => {
  vi.useFakeTimers();
  const feature = (properties: object) => ({
    properties: {
      street: 'Rua das Laranjeiras',
      district: 'Laranjeiras',
      city: 'Rio de Janeiro',
      state: 'Rio de Janeiro',
      country: 'Brasil',
      countrycode: 'BR',
      type: 'house',
      ...properties,
    },
    geometry: { type: 'Point', coordinates: [-43.19, -22.93] },
  });
  const fetch = vi.fn<(url: URL) => Promise<Response>>(async () =>
    Response.json({
      features: [
        feature({ name: 'Bakery', housenumber: '370' }),
        feature({ housenumber: '370' }),
        feature({ name: '', street: '' }),
      ],
    }),
  );
  vi.stubGlobal('fetch', fetch);
  const search = photonSearch(
    '370, Rua das Laranjeiras',
    defaultPhotonUrl,
    [-22.9, -43.2],
    new AbortController().signal,
  );
  await vi.runAllTimersAsync();
  expect(await search).toEqual([
    {
      display_name:
        'Rua das Laranjeiras, 370, Laranjeiras, Rio de Janeiro, Brasil',
      title: 'Rua das Laranjeiras, 370',
      detail: 'Laranjeiras · Rio de Janeiro, RJ',
      lat: '-22.93',
      lon: '-43.19',
      approximate: false,
      near: true,
    },
  ]);
  // One request, with more places to sort than the five that show.
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch.mock.calls[0][0].searchParams.get('limit')).toBe('10');
});

it('orders a kept answer by where the device is by then, and never sends it', async () => {
  vi.useFakeTimers();
  const at = (city: string, coordinates: number[]) => ({
    properties: {
      type: 'street',
      name: 'Rua do Teste',
      city,
      country: 'Brasil',
    },
    geometry: { type: 'Point', coordinates },
  });
  const fetch = vi.fn<(url: URL) => Promise<Response>>(async () =>
    Response.json({
      features: [at('Recife', [-34.9, -8.05]), at('Manaus', [-60.02, -3.1])],
    }),
  );
  vi.stubGlobal('fetch', fetch);
  const search = async () => {
    const found = photonSearch(
      'Rua do Teste',
      defaultPhotonUrl,
      [-22.9, -43.2],
      new AbortController().signal,
    );
    await vi.runAllTimersAsync();
    return (await found).map(({ detail }) => detail!.split(/[,·]/)[0].trim());
  };
  expect(await search()).toEqual(['Recife', 'Manaus']);
  setDevicePosition([-3.123456, -60.023456]);
  expect(await search()).toEqual(['Manaus', 'Recife']);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(String(fetch.mock.calls[0][0])).not.toMatch(/3\.1|60\.0/);
});
