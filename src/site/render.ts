import { createSSRApp, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';

/**
 * What a page's HTML entry can ask for with a `<!--prerender:name-->` mark
 * (`prerender` in vite.config.ts): its whole body or, in a page whose body is
 * not a component yet, the main navigation. Loaded by the development server
 * or the build's own renderer, never by a page.
 */
const PARTS: Record<string, () => Promise<{ default: Component }>> = {
  'app-nav': () => import('../ui/AppNav.vue'),
  help: () => import('./HelpPage.vue'),
  'not-found': () => import('./NotFoundPage.vue'),
};
/** What Vue leaves in the markup to find its way when it hydrates it. */
const HYDRATION_MARKS = /<!--(?:\[|\]|v-if)?-->/g;

/**
 * The markup of the part `name` with `props`. No page hydrates it, so it
 * carries none of Vue's own marks.
 */
export async function renderPart(
  name: string,
  props?: Record<string, string>,
): Promise<string> {
  const part = PARTS[name];
  if (!part) throw new Error(`Nothing to prerender named ${name}`);
  const app = createSSRApp((await part()).default, props);
  return (await renderToString(app)).replace(HYDRATION_MARKS, '');
}
