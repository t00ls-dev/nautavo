import { JSDOM } from 'jsdom';
import type { Language } from '../languages';
import type { AppArea } from './areas';

// What the modules of the app read as they load or draw: its icons are made
// by the page (src/icons.ts), and its texts and title kept there too.
const page = new JSDOM('<!doctype html><title></title>', {
  url: new URL('/plan', import.meta.env.SITE_URL).href,
});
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

/**
 * The app as it opens, before it knows anything of the visit, in the language
 * asked: what React takes over in the browser (src/app/main.tsx).
 */
export async function firstHtml(
  area: AppArea,
  language: Language,
): Promise<string> {
  // Only now: these modules need the page above.
  const [{ App }, { rest }, { setLanguage }, { renderToString }, router] =
    await Promise.all([
      import('./App'),
      import('./rest'),
      import('../i18n'),
      import('react-dom/server'),
      import('react-router'),
    ]);
  // As the page that opens on it does (src/app/main.tsx).
  if (area !== 'plan') await rest.load();
  setLanguage(language);
  // Less the hints React adds for the brand's images, which follow at once.
  return renderToString(
    <router.StaticRouter location={`/${area}`}>
      <App />
    </router.StaticRouter>,
  ).replace(/^(?:<link rel="preload"[^>]*>)+/, '');
}
