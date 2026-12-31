import {
  getLanguage,
  isTranslated,
  retranslate,
  translateDocument,
  type Translated,
} from '../i18n';

/**
 * React writes its own text translated (`t`), and the modules of src/ that
 * draw apart from it write English, which is translated here in the elements
 * they draw in. Some of those hold React's text too, which is left as it is:
 * it is no English source.
 */
const DRAWN = [
  // The map: its controls, credits, markers, popups and menu of layers.
  '#map',
  '#layers-menu',
  '#point-menu',
  '#location-notice',
  '#snackbar',
  '.suggestions[role="listbox"]',
  // What each of them draws in the areas.
  '#elevation',
  '#activity-charts',
  '.settings-section:has(> #settings-services)',
  '.settings-section:has(> #settings-development)',
  // The dialogs beside React's page (src/layouts/AppLayout.astro).
  'body > dialog',
  '#print-document',
].join();

const names = new WeakMap<Element, Translated>();
/** Translates one of them: what it holds and its own name. */
function translateIn(element: Element): void {
  translateDocument(element);
  const name = element.getAttribute('aria-label');
  if (name === null) return;
  const now = retranslate(name, names.get(element));
  names.set(element, now);
  if (name !== now.words) element.setAttribute('aria-label', now.words);
}
/** Whether some of it was ever translated: until then it is all in
 * English as it was drawn, with nothing to look for in it. */
let translated = false;
/** Translates all of it, as the page opens and on another language. */
export function translateDrawn(): void {
  translated ||= isTranslated(getLanguage());
  if (!translated) return;
  for (const element of document.querySelectorAll(DRAWN)) translateIn(element);
}
/** Translates what is drawn from now on. */
export function followDrawn(): void {
  let pending = new Set<Element>();
  new MutationObserver((changes) => {
    if (!translated) return;
    const first = !pending.size;
    for (const { target, addedNodes } of changes)
      for (const node of [target, ...addedNodes]) {
        const element = node instanceof Element ? node : node.parentElement;
        const drawn = element?.closest(DRAWN);
        if (drawn) pending.add(drawn);
      }
    if (!first || !pending.size) return;
    queueMicrotask(() => {
      const drawn = pending;
      pending = new Set();
      for (const element of drawn) translateIn(element);
    });
  }).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['placeholder', 'aria-label', 'title'],
  });
}
