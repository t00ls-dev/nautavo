import { readdirSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { developmentServer } from '../config/dev-server';
import { siteProfile } from '../config/profile';
import { PAGE_AREAS } from '../src/app-nav';
import { languagePage } from '../src/language-pages';
import {
  DEFAULT_LANGUAGE,
  languages,
  translatedLanguages,
} from '../src/languages';
import { SECURITY_HEADERS } from '../src/security-headers';
import worker from '../src/worker';
import {
  BUILT,
  builtPages,
  pageFile,
  readPage,
  readRepoFile,
  repoPath,
} from './repo-files';

// The home page and the pages of text in the language of their address
// (src/language-pages.ts), by the Worker on the files of the build. What the
// real one answers, with the headers of public/_headers, is in
// acceptance-links.spec.ts.

const SITE = 'https://nautavo.com';
/** Those with a file in each language: all but the app and the page not
 * found. */
const pages = builtPages().filter(
  (file) => !['plan.html', '404.html'].includes(file),
);
const addressOf = (file: string) =>
  `/${file.replace('.html', '').replace('index', '')}`;

/** The static files' binding, as `html_handling` in wrangler.jsonc has it. */
const files = (own = (file: string) => readPage(file)) => {
  const asked: { path: string; method: string; kept: string | null }[] = [];
  return {
    asked,
    fetch(request: Request | URL) {
      const { url, method, headers } = new Request(request);
      const { pathname } = new URL(url);
      asked.push({
        path: pathname,
        method,
        kept: headers.get('If-None-Match'),
      });
      let page: string;
      try {
        page = own(`${pathname.slice(1) || 'index'}.html`);
      } catch {
        return Promise.resolve(new Response(null, { status: 404 }));
      }
      const answer = { 'Cache-Control': 'of its rule', ETag: `"${pathname}"` };
      return Promise.resolve(
        headers.get('If-None-Match') === answer.ETag
          ? new Response(null, { status: 304, headers: answer })
          : new Response(method === 'HEAD' ? null : page, { headers: answer }),
      );
    },
  };
};
const ask = (path: string, init?: RequestInit, assets = files()) =>
  worker.fetch(new Request(SITE + path, init), { ASSETS: assets });

describe('a page in the language of its address', () => {
  it('has its whole HTML in each language, as the file it is', async () => {
    for (const file of pages)
      for (const language of languages) {
        const answer = await ask(`${addressOf(file)}?ref=a&lang=${language}`);
        expect(answer.status).toBe(200);
        const html = await answer.text();
        expect(html).toBe(readPage(pageFile(file, language)));
        expect(html).toContain(`<html lang="${language}">`);
      }
  });

  it('keeps the headers of a file, not those of the answers of the Worker', async () => {
    const answer = await ask('/help?lang=es');
    expect(answer.headers.get('Cache-Control')).toBe('of its rule');
    expect(answer.headers.get('X-Robots-Tag')).toBeNull();
    for (const name of Object.keys(SECURITY_HEADERS))
      expect(answer.headers.get(name), name).toBeNull();
  });

  it('is asked for with the method and the copy the browser has', async () => {
    const assets = files();
    const head = await ask('/help?lang=es', { method: 'HEAD' }, assets);
    expect([head.status, await head.text()]).toEqual([200, '']);
    const kept = { 'If-None-Match': '"/languages/es/help"' };
    const again = await ask('/help?lang=es', { headers: kept }, assets);
    expect(again.status).toBe(304);
    expect(assets.asked).toEqual([
      { path: '/languages/es/help', method: 'HEAD', kept: null },
      {
        path: '/languages/es/help',
        method: 'GET',
        kept: kept['If-None-Match'],
      },
    ]);
    // The same page in another language is another one.
    const other = await ask('/help?lang=pt-BR', { headers: kept }, assets);
    expect(other.status).toBe(200);
  });

  it('is in the default one at the bare address and for any code that is not exactly one', async () => {
    for (const query of [
      '',
      '?ref=a',
      '?lang=',
      '?lang=pt',
      '?lang=en',
      '?lang=PT-BR',
      '?lang=es-MX',
      '?lang=fr',
      '?lang=all',
      '?lang=../es',
    ]) {
      const answer = await ask(`/help${query}`, {
        // What the browser prefers is the page's to follow, not the Worker's.
        headers: { 'Accept-Language': 'pt-BR' },
      });
      expect(await answer.text(), query).toBe(readPage('help.html'));
    }
  });

  it('comes with every text to the app of a tab of before, which does not name its language', async () => {
    const script = { headers: { 'Sec-Fetch-Dest': 'empty' } };
    for (const page of PAGE_AREAS)
      expect(await (await ask(`/${page}`, script)).text()).toBe(
        readPage(`languages/all/${page}.html`),
      );
    // Any other page has none, and one that names its language is in it.
    expect(await (await ask('/komoot-alternative', script)).text()).toBe(
      readPage('komoot-alternative.html'),
    );
    for (const language of languages)
      expect(await (await ask(`/help?lang=${language}`, script)).text()).toBe(
        readPage(pageFile('help.html', language)),
      );
  });

  it('shows the default alone in the page with every text, which the browser may open on Back', () => {
    for (const page of PAGE_AREAS) {
      const { body } = new DOMParser().parseFromString(
        readPage(`languages/all/${page}.html`),
        'text/html',
      );
      const articles = [...body.querySelectorAll('article')];
      expect(articles.map(({ lang }) => lang)).toEqual(languages);
      expect(
        articles.filter(({ hidden }) => !hidden).map(({ lang }) => lang),
      ).toEqual([DEFAULT_LANGUAGE]);
    }
  });

  it('is the page itself on the files of a version without it', async () => {
    const before = files((file) => {
      if (file.startsWith('languages/')) throw new Error('None');
      return readPage(file);
    });
    for (const path of ['/help?lang=es', '/help', '/?lang=pt-BR'])
      expect((await ask(path, undefined, before)).status, path).toBe(200);
  });

  it('has no address but its own', async () => {
    for (const path of ['/languages/es', '/languages/es/help', '/languages/'])
      expect((await ask(path)).status, path).toBe(404);
    // And nothing else is taken for one.
    for (const path of ['/nope?lang=es', '/help/x?lang=es', '/api/x?lang=es'])
      expect((await ask(path)).status, path).toBe(404);
    expect((await ask('/help?lang=es', { method: 'POST' })).status).toBe(404);
  });
});

it('the Worker answers exactly the pages that have a file in another language', () => {
  const { config } = ts.parseConfigFileTextToJson(
    'wrangler.jsonc',
    readRepoFile('wrangler.jsonc'),
  ) as { config: { assets: { run_worker_first: string[] } } };
  expect(config.assets.run_worker_first.sort()).toEqual(
    ['/api/*', '/languages/*', ...pages.map(addressOf)].sort(),
  );
  for (const language of translatedLanguages)
    expect(
      [
        `${language}.html`,
        ...readdirSync(repoPath(`${BUILT}/site/languages/${language}`)).map(
          (file) => `${language}/${file}`,
        ),
      ].sort(),
    ).toEqual(pages.map((file) => pageFile(file, language).slice(10)).sort());
});

it('every address asks for one file', () => {
  const own = (path: string, headers = {}) =>
    languagePage(new URL(SITE + path), new Headers(headers));
  expect(own('/')).toBeNull();
  expect(own('/?lang=es')).toBe('/languages/es');
  expect(own('/help?lang=pt-BR')).toBe('/languages/pt-BR/help');
  expect(own('/help?lang=en-US')).toBeNull();
  expect(own('/help', { 'Sec-Fetch-Dest': 'document' })).toBeNull();
});

it('the development server gives the same pages, and leaves the app its own', async () => {
  const stack: {
    handle: (req: object, res: object, next: () => void) => void;
  }[] = [];
  const { configureServer } = developmentServer(await siteProfile(false), {});
  const start = (configureServer as unknown as (server: object) => () => void)({
    middlewares: { stack },
  });
  start();
  /** The address Astro gets for the one asked for. */
  const given = (url: string, headers = {}) => {
    const req = { url, headers };
    for (const { handle } of stack)
      handle(req, { setHeader: () => undefined }, () => undefined);
    return req.url;
  };
  for (const file of pages) {
    const path = addressOf(file);
    expect(given(`${path}?lang=es`)).toBe(
      `/languages/es${path === '/' ? '' : path}`,
    );
    for (const url of [path, `${path}?lang=en-US`, `${path}?lang=pt`])
      expect(given(url, { 'sec-fetch-dest': 'empty' })).toBe(url);
  }
  expect(given('/plan?lang=es')).toBe('/plan?lang=es');
  for (const area of ['saved', 'settings', 'account'])
    expect(given(`/${area}?lang=es`)).toBe(`/areas/${area}?lang=es`);
});
