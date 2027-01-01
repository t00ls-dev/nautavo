import { askedLanguage, isTranslated, preferredLanguage } from './language';
import { readText, showText } from './page-text';

// The first script of the home page and the pages of text, a file the security
// policy allows, in the head before anything shows. An address that names a
// language has the page in it already. The bare one is in the default language:
// where this device reads another, it asks for that page at once and holds this
// text back until the page's own script (src/help.ts, src/home/home.ts) has put
// the other in, or could not.

const language = preferredLanguage();
if (!askedLanguage() && isTranslated(language)) {
  document.documentElement.dataset.text = language;
  window.pageText = readText(location.pathname, language).catch(() => null);
  // Nobody took it: the page's own script did not run. A page always reads.
  addEventListener('load', () => {
    if (window.pageText) showText();
  });
}
