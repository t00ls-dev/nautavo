import type { AppArea } from '../app/areas';
import { JSDOM } from 'jsdom';
import pages from 'virtual:site-pages';
import { elementOf } from './parts-of';

const page = new JSDOM(pages.plan, {
  url: new URL('/plan', import.meta.env.SITE_URL).href,
});
// What the modules of the app read as they load or draw: its icons are made
// by the page (src/icons.ts), and its texts and title kept there too.
for (const name of [
  'window',
  'document',
  'location',
  'history',
  'navigator',
  'localStorage',
  'sessionStorage',
  'Element',
  'HTMLElement',
  'Node',
  'NodeFilter',
] as const)
  Object.defineProperty(globalThis, name, {
    value: page.window[name],
    configurable: true,
  });

/** Elevation, which src/elevation-ui.ts draws and React only puts in its place,
 * from the app's page in plan.html. */
export const elevation = elementOf(page.window.document, '#elevation');

/**
 * The app as it opens, before it knows anything of the visit, in the language
 * asked: what React takes over in the browser (react/app/main.tsx).
 */
export async function firstHtml(area: AppArea, language: 'en' | 'pt') {
  // Only now: these modules need the page above.
  const [
    { App },
    { rest },
    { setLanguage },
    { updateSeo },
    { renderToString },
    router,
  ] = await Promise.all([
    import('../app/App'),
    import('../app/rest'),
    import('../../src/i18n'),
    import('../../src/seo'),
    import('react-dom/server'),
    import('react-router'),
  ]);
  // As the page that opens on it does (react/app/main.tsx).
  if (area !== 'plan') await rest.load();
  setLanguage(language);
  updateSeo(language, area === 'plan' ? 'app' : area);
  return {
    title: document.title,
    // Less the hints React adds for the brand's images, which follow at once.
    html: renderToString(
      <router.StaticRouter location={`/${area}`}>
        <App />
      </router.StaticRouter>,
    ).replace(/^(?:<link rel="preload"[^>]*>)+/, ''),
  };
}
