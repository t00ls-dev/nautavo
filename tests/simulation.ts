// A simulation of the snackbar with made-up data (#453), to try it in the
// real interface. Only the `simulation` mode puts it in the page
// (vite.config.ts: `npm run simulation`, or a build in that mode for the
// preview); the site's own build never does. With `?simulate=` the library
// is a separate database of made-up entries and the account is never asked,
// so the browser's own library and account stay as they are:
//
// - `?simulate=recover`: a saved route and a favorite show, then their
//   storage breaks; Save backup saves nothing and reads them again, finding
//   the storage working, so the next tap saves both.
// - `?simulate=fail`: the same, but the storage stays broken.
// - `?simulate=success`, `info`, `warning` or `error`: opening Settings shows
//   that kind of snackbar, as a demonstration only.
import { failReads, type Failing } from './failing-reads';
import { favorite, record } from './library-fixture';
import { ACCOUNT_PATH, AUTH_PATH } from '../src/account-format';
import {
  importLibraryBackup,
  libraryChanges,
  LIBRARY_DATABASE,
} from '../src/saved-routes';
import { snackbar, type SnackbarKind } from '../src/snackbar';

const scenario = new URLSearchParams(location.search).get('simulate');
const SIMULATED_DATABASE = `${LIBRARY_DATABASE}-simulation`;

/** The library opens its own database, and the account is never asked. */
function isolate() {
  const factory = IDBFactory.prototype;
  for (const method of ['open', 'deleteDatabase'] as const) {
    const real = Object.getOwnPropertyDescriptor(factory, method)!.value as (
      name: string,
      ...rest: unknown[]
    ) => IDBOpenDBRequest;
    Object.defineProperty(factory, method, {
      configurable: true,
      value(this: IDBFactory, name: string, ...rest: unknown[]) {
        return Reflect.apply(real, this, [
          name === LIBRARY_DATABASE ? SIMULATED_DATABASE : name,
          ...rest,
        ]);
      },
    });
  }
  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(
      input instanceof Request ? input.url : String(input),
      location.href,
    );
    return url.origin === location.origin &&
      [AUTH_PATH, ACCOUNT_PATH].some((path) => url.pathname.startsWith(path))
      ? Promise.reject(new TypeError('No account in the simulation'))
      : realFetch(input, init);
  };
}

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
  // Storage works again from the first tap on Save backup, after it is
  // refused: that tap saves nothing and reads both lists again.
  if (recovers)
    document.addEventListener(
      'click',
      (event) => {
        if ((event.target as Element).closest('#backup-routes'))
          failing.clear();
      },
      { capture: true },
    );
}

const DEMO: Record<SnackbarKind, [string, string]> = {
  success: ['Backup saved', 'Backup salvo'],
  info: ['Sync in progress', 'Sincronização em andamento'],
  warning: ['No connection', 'Sem conexão'],
  error: ['Backup not saved', 'Backup não salvo'],
};
/** Opening Settings shows a snackbar of `kind`, each time. */
function demonstrate(kind: SnackbarKind) {
  const settings = document.getElementById('settings-dialog')!;
  const bar = snackbar(document.getElementById('settings-snackbar')!);
  new MutationObserver(() => {
    if (!settings.hasAttribute('open')) return;
    const [en, pt] = DEMO[kind];
    setTimeout(
      () =>
        bar.show({
          kind,
          message: document.documentElement.lang.startsWith('pt') ? pt : en,
          keepClear: [
            settings.querySelector<HTMLElement>('.dialog-header')!,
            document.querySelector<HTMLElement>('.settings-backup')!,
          ],
        }),
      600,
    );
  }).observe(settings, { attributes: true, attributeFilter: ['open'] });
}

if (scenario) {
  isolate();
  if (scenario === 'fail' || scenario === 'recover')
    void breakStorage(scenario === 'recover');
  else if (Object.hasOwn(DEMO, scenario))
    addEventListener(
      'DOMContentLoaded',
      () => demonstrate(scenario as SnackbarKind),
      { once: true },
    );
}
