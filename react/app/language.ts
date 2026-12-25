import { speakLanguage, type Language } from '../../src/i18n';
import { address } from './address';
import { OFFLINE_PART } from './on-demand';
import { device, planner } from './sessions';
import { translateDrawn } from './translate';
import { loadWords, speaks } from './words';

/** The language last asked for, whose words may still be to come. */
let asked: Language;

/**
 * Puts the whole page in `language`: React's text, the route's link, the
 * address and what is drawn apart from React. `keep` when it was chosen here,
 * and not the link's. Its words are there by then (`prepareParts`), or come
 * first.
 */
export function speak(language: Language, keep: boolean): void {
  asked = language;
  if (!speaks(language)) {
    // Another chosen meanwhile stays.
    const still = (then: () => void) => () => {
      if (asked === language) then();
    };
    loadWords().then(
      still(() => speak(language, keep)),
      still(() => planner.say(OFFLINE_PART, true)),
    );
    return;
  }
  // The words and the route first: what follows the device reads both.
  speakLanguage(language);
  planner.speak(language);
  device.speak(language, keep);
  address.write();
  translateDrawn();
}
