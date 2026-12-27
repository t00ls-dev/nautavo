/** A control of the interface's language, and whether Settings has it. */
export interface LanguageControl {
  what: string;
  inSettings: boolean;
}

/**
 * The controls a page offers to change its language, found by what they do,
 * not by a name of this version: a list with a language among its choices, a
 * control named after a language, and a link to the page's text in another.
 * `shown` leaves out what does not show. It runs in the page
 * (`page.evaluate(languageControls, true)`), so it uses nothing of this file.
 */
export function languageControls(
  shown: boolean,
  root: Document = document,
): LanguageControl[] {
  const LANGUAGE =
    /^(en|pt|pt-br|english|ingl[eê]s|portugu[eê]s|portuguese|language|idioma)\b/i;
  const ALONE =
    /^(en|pt|pt-br|english|ingl[eê]s|portugu[eê]s|portuguese)( ?\(.*\))?$/i;
  const text = (e: Element) => (e.textContent ?? '').trim();
  const speaks = (e: Element) =>
    (e.closest('[lang]')?.getAttribute('lang') ?? 'en').slice(0, 2);
  const changes = (e: Element) => {
    if (e.matches('select, [role="listbox"], [role="radiogroup"]'))
      return [...e.querySelectorAll('option, [role="option"], [role="radio"]')]
        .map(text)
        .some((choice) => ALONE.test(choice));
    const id = e.getAttribute('id');
    const label = id && root.querySelector(`label[for="${CSS.escape(id)}"]`);
    const names = [
      e.getAttribute('aria-label') ?? '',
      e.getAttribute('title') ?? '',
      text(e),
      label ? text(label) : '',
      e.closest('label') ? text(e.closest('label')!) : '',
    ].map((name) => name.trim());
    // A short name, not a sentence that begins with one of these words.
    if (names.some((name) => name.length < 24 && LANGUAGE.test(name)))
      return true;
    const href = e.getAttribute('href');
    if (href === null) return false;
    if (e.hasAttribute('hreflang')) return true;
    const own = root.defaultView?.location.href ?? 'https://nautavo.com/';
    const url = new URL(href, own);
    if (url.origin !== new URL(own).origin) return false;
    const to =
      /-(en|pt)$/.exec(url.hash)?.[1] ?? url.searchParams.get('lang') ?? '';
    return to !== '' && to !== speaks(e);
  };
  return [
    ...root.querySelectorAll(
      'a[href], area[href], button, input, select, summary, [role="button"], [role="link"], [role="listbox"], [role="radiogroup"], [role^="menuitem"], [role="tab"]',
    ),
  ]
    .filter((e) => !shown || e.checkVisibility({ visibilityProperty: true }))
    .filter(changes)
    .map((e) => ({
      what: `${e.localName} ${e.getAttribute('id') ?? e.getAttribute('href') ?? text(e)}`,
      inSettings: e.closest('#settings-area') !== null,
    }));
}
