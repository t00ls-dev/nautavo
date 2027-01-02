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
  /** A language, or the word itself, in a name, as "Read in Portuguese". */
  const LANGUAGE =
    /(^|[^\p{L}])(english|englisch|engels|anglais|ingl[eê]s|inglese|portuguese|portugu[eê]s|spanish|español|espanhol|chinese|chin[eê]s|chino|chinois|chinesisch|cinese|chinees|russian|russo|ruso|russe|russisch|thai|tailand[eê]s|tailand[eé]s|thaï|thailändisch|thailandese|thais|japanese|japon[eê]s|japonais|japanisch|giapponese|japans|french|français|francés|francês|german|deutsch|alem[aáã]n|alemão|italian|italiano|italien|lingu[ae]|dutch|nederlands|neerland[eê]s|holand[eê]s|néerlandais|olandese|taal|talen|sprachen?|langues?|korean|coreano|coréen|koreanisch|koreaans|корейск|indonesian|indonesia|indonésio|indonesio|indonésien|indonesisch|indonesiano|bahasa|languages?|idiomas?)(?!\p{L})|한국어|언어|русск|язык|ไทย|ภาษา|日本語|言語|中文|语言|語言/iu;
  /** Its code, only as the whole name, alone or as "PT / EN". */
  const CODE =
    /^(en|pt|es|fr|de|it|nl|ja|zh|th|ru|ko|id)(-[a-z]{2}|-han[st])?(\s*[/|·-]\s*(en|pt|es|fr|de|it|nl|ja|zh|th|ru|ko|id)(-[a-z]{2}|-han[st])?)*$/i;
  const text = (e: Element) => (e.textContent ?? '').trim();
  /** The language of a code, with the script of Chinese, which has two. */
  const spoken = (code: string) =>
    /^(zh-han[st]|[a-z]{2})/.exec(code.toLowerCase())?.[1] ?? code;
  const speaks = (e: Element) =>
    spoken(e.closest('[lang]')?.getAttribute('lang') ?? 'en-US');
  /** A short name, not a sentence that happens to speak of a language. */
  const names = (name: string) =>
    CODE.test(name) || (name.length < 40 && LANGUAGE.test(name));
  const changes = (e: Element) => {
    const id = e.getAttribute('id');
    const label = id && root.querySelector(`label[for="${CSS.escape(id)}"]`);
    const list = e.matches('select, [role="listbox"], [role="radiogroup"]');
    if (
      [
        e.getAttribute('aria-label') ?? '',
        e.getAttribute('title') ?? '',
        label ? text(label) : '',
        ...(list
          ? [
              ...e.querySelectorAll('option, [role="option"], [role="radio"]'),
            ].map(text)
          : [text(e), text(e.closest('label') ?? e)]),
      ].some((name) => names(name.trim()))
    )
      return true;
    const href = e.getAttribute('href');
    if (href === null) return false;
    if (e.hasAttribute('hreflang')) return true;
    const own = root.defaultView?.location.href ?? 'https://nautavo.com/';
    const url = new URL(href, own);
    if (url.origin !== new URL(own).origin) return false;
    const to =
      /-(en|pt|es|fr|de|it|nl|ja|zh-hans|zh-hant|th|ru|ko|id)$/.exec(
        url.hash,
      )?.[1] ??
      url.searchParams.get('lang') ??
      '';
    return to !== '' && spoken(to) !== speaks(e);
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
