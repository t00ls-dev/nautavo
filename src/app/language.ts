import { byId } from '../dom';
import { speakLanguage, speaks, type Language } from '../i18n';
import { notify } from '../snackbar';
import { address } from './address';
import { OFFLINE_PART } from './on-demand';
import { device, planner } from './sessions';
import { translateDrawn } from './translate';
import { loadWords } from './words';

/** The language last asked for, whose words may still be to come. */
let asked: Language;
/** Takes away the notice of a choice that failed, once another works. */
let refused: () => void = () => undefined;

/**
 * Puts the whole page in `language`: React's text, the route's link, the
 * address and what is drawn apart from React. `keep` when it was chosen here,
 * and not the link's. Its words are there by then (`prepareParts`), or come
 * first. `wanted` is the language of the address, where the page shows another
 * only because the words of that one did not come.
 */
export function speak(
  language: Language,
  keep: boolean,
  wanted = language,
): void {
  asked = language;
  if (!speaks(language)) {
    // Another chosen meanwhile stays.
    const still = (then: () => void) => () => {
      if (asked === language) then();
    };
    loadWords(language).then(
      still(() => speak(language, keep, wanted)),
      still(() => {
        // Said where it was asked for: over Settings, or in Plan for a link.
        if (keep)
          refused = notify({
            kind: 'error',
            message: OFFLINE_PART,
            from: byId('language'),
          });
        else planner.say(OFFLINE_PART, true);
      }),
    );
    return;
  }
  refused();
  // The words and the route first: what follows the device reads both.
  speakLanguage(language);
  address.language = wanted;
  planner.speak(language);
  device.speak(language, keep);
  address.write();
  translateDrawn();
}
