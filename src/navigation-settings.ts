import { byId as $ } from './dom';
import { getLanguage, t, writtenIn, type Language } from './i18n';
import { icon, iconControl } from './icons';
import { PREFERENCE, readPreference, writePreference } from './preferences';

/**
 * The navigation switches kept as device preferences: the start notice,
 * automatic recalculation and spoken directions, each with its checkboxes
 * in the start notice and Settings, plus the speech itself. They are set up
 * with the page, since Settings shows them before navigation is loaded.
 */

/** How long the "Automatic recalculation on" chip stays at start, ms. */
const AUTO_REROUTE_NOTICE = 10000;

// Device preferences, 'off' after "Don't show this notice again" or when the
// traveler turns automatic recalculation off; absent means on.
export const noticeWanted = () =>
  readPreference(PREFERENCE.navigationNotice) !== 'off';
const rememberNotice = (show: boolean) =>
  writePreference(PREFERENCE.navigationNotice, show ? null : 'off');
const voiceWanted = () => readPreference(PREFERENCE.navigationVoice) === 'on';
const rememberVoice = (on: boolean) =>
  writePreference(PREFERENCE.navigationVoice, on ? 'on' : null);
const autoRerouteWanted = () =>
  readPreference(PREFERENCE.autoReroute) !== 'off';
const rememberAutoReroute = (on: boolean) =>
  writePreference(PREFERENCE.autoReroute, on ? null : 'off');

/** A voice's code names a region and no script: `zh-TW` for `zh-Hant`. */
function voiceCode(code: string): string {
  const own = new Intl.Locale(code);
  return own.script
    ? `${own.language}-${own.region ?? own.maximize().region}`
    : code;
}
/**
 * The code the browser speaks `language` by: that of a voice this device has,
 * in the first variant of it among the device's languages (`wanted`, in
 * order). The interface's own, where it comes before or none has a voice, and
 * the browser decides. Only what is heard changes, never the words.
 */
export function spokenLanguage(
  language: Language,
  wanted: readonly string[],
  voices: readonly Pick<SpeechSynthesisVoice, 'lang' | 'localService'>[],
): string {
  for (const code of wanted) {
    if (writtenIn(code) !== writtenIn(language)) continue;
    if (voiceCode(code) === voiceCode(language)) break;
    // A remote voice would be given the text: the browser may choose one, as
    // it always could, but nothing here asks for it. Android writes "pt_PT".
    const voice = voices.find(
      ({ lang, localService }) =>
        localService &&
        lang.replaceAll('_', '-').toLowerCase() ===
          voiceCode(code).toLowerCase(),
    );
    if (voice) return voiceCode(code);
  }
  return voiceCode(language);
}

export function navigationSwitches(deps: { screen: HTMLDialogElement }) {
  // The start notice, turned back on in Settings.
  const noticeSetting = $<HTMLInputElement>('nav-notice-setting');
  noticeSetting.checked = noticeWanted();
  noticeSetting.onchange = () => rememberNotice(noticeSetting.checked);
  // Automatic recalculation, on unless the traveler turns it off: in the
  // start notice, in Settings or from the chip shown at start when the notice
  // is hidden, so travelers on a fixed course can follow it exactly.
  const autoNotice = $<HTMLInputElement>('nav-notice-reroute'),
    autoSetting = $<HTMLInputElement>('auto-reroute-setting'),
    autoChip = $('nav-auto-reroute');
  let autoReroute = autoRerouteWanted(),
    autoChipTimer = 0;
  const setAutoReroute = (on: boolean) => {
    autoReroute = on;
    rememberAutoReroute(on);
    autoNotice.checked = autoSetting.checked = on;
    if (!on) hideAutoChip();
  };
  function hideAutoChip() {
    clearTimeout(autoChipTimer);
    autoChip.hidden = true;
  }
  autoNotice.checked = autoSetting.checked = autoReroute;
  autoSetting.onchange = () => setAutoReroute(autoSetting.checked);
  /** Speaks English source text in the interface language, if voice is on. */
  function say(text: string | null) {
    if (!text || !voiceOn || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(t(text));
    utterance.lang = spokenLanguage(
      getLanguage(),
      navigator.languages,
      speechSynthesis.getVoices(),
    );
    speechSynthesis.speak(utterance);
  }
  /** Asks for the voices before the first words, as some browsers only then
   * start to load them: every phrase then has the same one. */
  function loadVoices() {
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
  }
  function silence() {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }
  // Spoken directions (#190), off by default: the start notice, Settings and
  // a button on the navigation screen turn them on or off.
  const voiceNotice = $<HTMLInputElement>('nav-notice-voice'),
    voiceSetting = $<HTMLInputElement>('voice-setting'),
    voiceButton = $<HTMLButtonElement>('nav-voice');
  let voiceOn = voiceWanted();
  const showVoice = () => {
    if (voiceOn) loadVoices();
    voiceNotice.checked = voiceSetting.checked = voiceOn;
    iconControl(
      voiceButton,
      voiceOn ? 'volume' : 'volume-off',
      voiceOn ? 'Voice on' : 'Voice off',
      true,
    );
    voiceButton.setAttribute('aria-pressed', String(voiceOn));
  };
  const setVoice = (on: boolean) => {
    voiceOn = on;
    rememberVoice(on);
    if (!on) silence();
    showVoice();
  };
  showVoice();
  voiceSetting.onchange = () => setVoice(voiceSetting.checked);
  voiceButton.onclick = () => {
    setVoice(!voiceOn);
    // A tap lets iOS speak; it also says the switch worked.
    if (voiceOn) say('Voice on');
  };
  $('nav-auto-reroute-off').onclick = () => {
    setAutoReroute(false);
    deps.screen.focus({ preventScroll: true });
  };
  autoChip.prepend(icon('route'));

  return {
    autoReroute: () => autoReroute,
    say,
    silence,
    hideAutoChip,
    /** Settings opened: show the stored notice choice. */
    syncSetting() {
      noticeSetting.checked = noticeWanted();
    },
    /** Don't show this notice again. */
    hideNotice() {
      rememberNotice(false);
      noticeSetting.checked = false;
    },
    /** The start notice opens with the current choices. */
    syncNotice() {
      autoNotice.checked = autoReroute;
      voiceNotice.checked = voiceOn;
      loadVoices();
    },
    /** What was changed in the start notice counts from here on: until then
     * it is only on the notice, so closing it leaves every choice as it was. */
    keepNotice() {
      if (autoNotice.checked !== autoReroute)
        setAutoReroute(autoNotice.checked);
      if (voiceNotice.checked !== voiceOn) setVoice(voiceNotice.checked);
    },
    /** The notice was skipped: a chip says recalculation is on, for a while. */
    remindAutoReroute() {
      if (!autoReroute) return;
      autoChip.hidden = false;
      autoChipTimer = window.setTimeout(hideAutoChip, AUTO_REROUTE_NOTICE);
    },
  };
}
