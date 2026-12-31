import { describe, expect, it } from 'vitest';
import worker from '../src/worker';
import { NOT_FOUND_PAGE, isPageAddress } from '../src/not-found-format';

const SITE = 'https://nautavo.com';
const PAGE = '<!doctype html><title>Nautavo: Page not found</title>';
/** The static files' binding, serving only the page not found. */
const assets = {
  asked: [] as string[],
  fetch(request: Request | URL) {
    const url = new URL(request instanceof Request ? request.url : request);
    this.asked.push(url.pathname);
    return Promise.resolve(
      url.pathname === NOT_FOUND_PAGE
        ? new Response(PAGE, { headers: { 'Content-Type': 'text/html' } })
        : new Response('Not found', { status: 404 }),
    );
  },
};
const ask = (path: string, method = 'GET') =>
  worker.fetch(new Request(SITE + path, { method }), { ASSETS: assets });

describe('the page not found', () => {
  it('tells a page address from a file or the API', () => {
    for (const path of ['/missing', '/help/old', '/old-page/', '/guide.html'])
      expect(isPageAddress(path), path).toBe(true);
    for (const path of [
      '/assets/app-1234.js',
      '/icon.png',
      '/api/missing',
      '/api/geocode/other',
    ])
      expect(isPageAddress(path), path).toBe(false);
  });

  it('answers a page address with the page, status 404 and no redirect, never indexed', async () => {
    const response = await ask('/no-such-page?lang=pt-BR');
    expect(response.status).toBe(404);
    expect(response.headers.get('Location')).toBeNull();
    expect(response.headers.get('Content-Type')).toBe(
      'text/html; charset=utf-8',
    );
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('Content-Security-Policy')).toContain(
      "script-src 'self'",
    );
    expect(await response.text()).toBe(PAGE);
    const head = await ask('/no-such-page', 'HEAD');
    expect(head.status).toBe(404);
    expect(await head.text()).toBe('');
  });

  it('keeps the plain 404 of missing files, the API and other methods', async () => {
    assets.asked.length = 0;
    for (const [path, method] of [
      ['/assets/missing-1234.js', 'GET'],
      ['/missing.png', 'GET'],
      ['/api/other', 'GET'],
      ['/no-such-page', 'POST'],
    ]) {
      const response = await ask(path, method);
      expect(response.status, path).toBe(404);
      expect(response.headers.get('Content-Type'), path).toBe(
        'text/plain; charset=utf-8',
      );
      expect(await response.text(), path).toBe('Not found');
    }
    expect(assets.asked).toEqual([]);
  });

  it('falls back to the plain 404 without the static files', async () => {
    const response = await worker.fetch(new Request(`${SITE}/no-such-page`));
    expect(response.status).toBe(404);
    expect(await response.text()).toBe('Not found');
  });
});
