import { askedLanguage, isTranslated, preferredLanguage } from './language';
import { askText, showText, TEXT_SCRIPT } from './page-text';

// The first script of the home page and the pages of text, a file the security
// policy allows, in the head before anything shows. In a language that is not
// the one of the page's HTML, which only the device knows, it asks for the
// text at once, a file apart, and holds the English one back until the page's
// own script (src/help.ts, src/home/home.ts) has put it in, or could not.

const language = askedLanguage() ?? preferredLanguage();
if (isTranslated(language)) {
  const { texts } = document.currentScript!.dataset;
  document.documentElement.dataset.text = language;
  // The development server has them in the page.
  if (texts) {
    const script = askText(
      (JSON.parse(texts) as Record<string, string>)[language],
    );
    script.id = TEXT_SCRIPT;
    // One that takes too long may hold the page's `load` back too.
    script.addEventListener('error', showText);
  }
  // After every script, whether it ran or not: a page always reads.
  addEventListener('load', showText);
}
