// Development in Settings (#520), loaded only by a development build
// (src/dev-mode.ts): the ID of the build this page loaded, and whether
// Turnstile's widget shows while it checks (src/turnstile.ts).
import { byId as $ } from './dom';
import { PREFERENCE, readPreference, writePreference } from './preferences';
import './dev-settings.css';

const SECTION = `<section class="settings-section" aria-labelledby="settings-development">
<h2 id="settings-development">Development</h2>
<div class="settings-card">
  <div class="settings-row"><span>Build</span><span id="dev-build" class="dev-build"></span></div>
  <label class="check switch-row settings-row"><input id="show-turnstile" type="checkbox" role="switch" /><span><span>Show Turnstile while it checks</span></span><span class="switch" aria-hidden="true"></span></label>
</div>
</section>`;

export function setupDevSettings(): void {
  document
    .querySelector('#settings-area .settings-body')!
    .insertAdjacentHTML('beforeend', SECTION);
  $('dev-build').textContent = import.meta.env.BUILD_ID;
  const toggle = $<HTMLInputElement>('show-turnstile');
  toggle.checked = readPreference(PREFERENCE.showTurnstile) === 'on';
  toggle.onchange = () =>
    writePreference(PREFERENCE.showTurnstile, toggle.checked ? 'on' : null);
}
