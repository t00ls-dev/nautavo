import { createSSRApp, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';

/**
 * The pages whose body is prerendered (`prerender` in vite.config.ts), each
 * named by the mark in its HTML entry: `<div id="app"><!--prerender:name--></div>`.
 * Loaded by the development server or the build's own renderer, never by a page.
 */
const PAGES: Record<string, () => Promise<{ default: Component }>> = {
  'not-found': () => import('./NotFoundPage.vue'),
};

/** The markup of the page `name`, in the state it hydrates in. */
export async function renderPage(name: string): Promise<string> {
  const page = PAGES[name];
  if (!page) throw new Error(`No page to prerender named ${name}`);
  return renderToString(createSSRApp((await page()).default));
}
