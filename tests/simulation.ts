// A simulation of Settings' snackbar with made-up data (#453), to try it in
// the real interface. Only `npm run simulation` puts it in the page
// (vite.config.ts); the site's own build never does. Open the page with:
//
// - `?simulate=fail`: a saved route and a favorite show, then their storage
//   breaks; Save backup saves nothing, and Try again fails again.
// - `?simulate=recover`: the same, but Try again finds the storage working.
// - `?simulate=states`: opening Settings shows the four kinds of snackbar,
//   one after another (only the error is part of the app).
import { failReads, type Failing } from './failing-reads';
import { favorite, record } from './library-fixture';
import { importLibraryBackup, libraryChanges } from '../src/saved-routes';
import { snackbar, type SnackbarKind } from '../src/snackbar';

const scenario = new URLSearchParams(location.search).get('simulate');
const read = () => {
  libraryChanges.dispatchEvent(new Event('synced'));
  return new Promise((done) => setTimeout(done, 500));
};

async function breakStorage(recovers: boolean) {
  failReads([]);
  const failing = (window as unknown as { failing: Failing }).failing;
  await new Promise((done) => addEventListener('load', done, { once: true }));
  // Names already there keep their entries, so a reload adds nothing.
  await importLibraryBackup({ routes: [record()], favorites: [favorite()] });
  await read();
  failing.add('routes').add('favorites');
  await read();
  if (recovers)
    document.addEventListener(
      'click',
      (event) => {
        if ((event.target as Element).closest('.snackbar-action'))
          failing.clear();
      },
      { capture: true },
    );
}

const STATES: [SnackbarKind, string, string][] = [
  ['success', 'Backup saved', 'Backup salvo'],
  ['info', 'Sync in progress', 'Sincronização em andamento'],
  ['warning', 'No connection', 'Sem conexão'],
  ['error', 'Backup not saved', 'Backup não salvo'],
];
function showStates() {
  const settings = document.getElementById('settings-dialog')!;
  const bar = snackbar(document.getElementById('settings-snackbar')!);
  let shown = false;
  new MutationObserver(() => {
    if (!settings.hasAttribute('open') || shown) return;
    shown = true;
    STATES.forEach(([kind, en, pt], index) =>
      setTimeout(() => {
        const portuguese = document.documentElement.lang.startsWith('pt');
        bar.show({
          kind,
          message: portuguese ? pt : en,
          ...(kind === 'error'
            ? { action: { label: 'Try again', run: () => undefined } }
            : {}),
        });
        if (index === STATES.length - 1) setTimeout(bar.hide, 2500);
      }, index * 2500),
    );
  }).observe(settings, { attributes: true, attributeFilter: ['open'] });
}

if (scenario === 'fail' || scenario === 'recover')
  void breakStorage(scenario === 'recover');
else if (scenario === 'states')
  addEventListener('DOMContentLoaded', showStates, { once: true });
