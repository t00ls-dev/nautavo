// What only a development build (src/dev-mode.ts) loads and adds to Settings:
// Services, the diagnostics of src/services-ui.ts, and Development (#520), with
// the ID of the build this page loaded and whether Turnstile's widget shows
// while it checks (src/turnstile.ts).
import { byId as $ } from './dom';
import { PREFERENCE, readPreference, writePreference } from './preferences';
import { setupServices, type ServicesDeps } from './services-ui';
import './dev-settings.css';

const SECTIONS = `<section class="settings-section services-section" aria-labelledby="settings-services">
<h2 id="settings-services">Services</h2>
<div id="services-status" class="settings-card"></div>
</section>
<section class="settings-section" aria-labelledby="settings-development">
<h2 id="settings-development">Development</h2>
<div class="settings-card">
  <div class="settings-row"><span>Build</span><span id="dev-build" class="dev-build"></span></div>
  <label class="check switch-row settings-row"><input id="show-turnstile" type="checkbox" role="switch" /><span><span>Show Turnstile while it checks</span></span></label>
</div>
</section>`;

export function setupDevSettings(services: ServicesDeps): void {
  document
    .querySelector('#settings-area .settings-body')!
    .insertAdjacentHTML('beforeend', SECTIONS);
  setupServices(services);
  $('dev-build').textContent = import.meta.env.BUILD_ID;
  const toggle = $<HTMLInputElement>('show-turnstile');
  toggle.checked = readPreference(PREFERENCE.showTurnstile) === 'on';
  toggle.onchange = () =>
    writePreference(PREFERENCE.showTurnstile, toggle.checked ? 'on' : null);
}
