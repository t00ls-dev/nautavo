import '../../src/style.css';
import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { startAnalytics } from '../../src/analytics';
import { whenIdle } from '../../src/dom';
import { getLanguage, isLanguage, preferredLanguage } from '../../src/i18n';
import { resumableNavigation } from '../../src/navigation-resume';
import {
  markHomeScreenApp,
  onlineAttempt,
  removeServiceWorker,
} from '../../src/offline';
import { keepPageScale } from '../../src/page-zoom';
import * as savedRoutes from '../../src/saved-routes';
import { stopTapHoldLoupe } from '../../src/tap-hold';
import { address } from './address';
import { App } from './App';
import { areaOf } from './areas';
import { APP_RUNS, firstWords, kept } from './first-words';
import { behind } from './Later';
import { speak } from './language';
import { prepareParts, resume } from './on-demand';
import { rest } from './rest';
import {
  device,
  favorites,
  library,
  map,
  panel,
  planner,
  weather,
} from './sessions';
import { taken } from './startup';
import { followDrawn } from './translate';
import { loadWords } from './words';

/** Reads what is saved; the trial starts with made-up routes. */
async function openLibrary() {
  await library.start();
  if (!import.meta.env.TRIAL || library.snapshot().routes?.length !== 0) return;
  const { saveSamples } = await import('./samples');
  await saveSamples();
  await library.read();
}

/** Reads the routes and the places kept on this device. */
function readKept(): void {
  void openLibrary();
  favorites.start();
}

const importSync = () => import('../../src/sync');
const whenOnline = onlineAttempt();
/** Its file comes alone; without a connection, once there is one. */
const sync = (): void =>
  void importSync().then(
    ({ setupSync }) => setupSync(),
    () => whenOnline(sync),
  );

/**
 * Starts the app, in the stages of react/app/startup.ts: all that begins on
 * its own as the page opens begins here.
 */
async function start() {
  document.dispatchEvent(new Event(APP_RUNS));
  // The specs write to the library and to the status line as the app itself
  // would: what they wrote in the page, React would not know of.
  if (import.meta.env.TESTED) Object.assign(window, { savedRoutes, planner });

  // `?lang=` first, then the link's language, then the device's (src/main.ts).
  const asked = new URLSearchParams(location.search).get('lang');
  const page = document.documentElement;
  const { hash: link } = location;
  const opensOnPlan = areaOf(location.pathname) === 'plan';
  // What Saved shows; the others ask for it after their first screen.
  if (!opensOnPlan) readKept();
  let language = isLanguage(asked)
    ? asked
    : (planner.linkLanguage ?? preferredLanguage());
  // What the first screen shows, where the app's own file is not all of it.
  // Without it that screen is drawn anew, with what there is.
  let whole = true;
  if (language !== 'en') {
    const words = loadWords().catch(() => (language = 'en'));
    await Promise.all([firstWords(), words]);
  }
  if (!opensOnPlan) await rest.load().catch(() => (whole = false));

  // The other areas and the language work without a connection as soon as the
  // interface answers: a fast device would answer just before their files end.
  if (opensOnPlan) await kept();

  // 1. The interface.
  /** The language of the page's HTML, as react/html/first.ts chose it. */
  const shown = page.lang;
  device.open(shown === 'pt-BR' ? 'pt' : 'en');
  speak(language, false);
  followDrawn();
  keepPageScale();
  stopTapHoldLoupe();

  const root = document.getElementById('app')!;
  const app = (
    <StrictMode>
      {/* An area shows in the tap itself, before anything else React draws. */}
      <BrowserRouter useTransitions={false}>
        <App />
      </BrowserRouter>
    </StrictMode>
  );
  panel.start();
  weather.start();
  // A reload during the navigation shows the route that was being followed, as
  // it was (a link would calculate it again), and offers to go on (#138).
  const interrupted = resumableNavigation(link, Date.now());
  if (planner.start(getLanguage(), interrupted?.route))
    address.write(planner.snapshot().hash);
  let { hash } = planner.snapshot();
  planner.subscribe(() => {
    if (planner.snapshot().hash === hash) return;
    hash = planner.snapshot().hash;
    address.write(hash);
  });
  address.follow(
    () => planner.snapshot().hash,
    (followed) => {
      if (!planner.openLink(followed, getLanguage())) return;
      library.forget();
      speak(planner.linkLanguage ?? getLanguage(), false);
    },
  );
  if (opensOnPlan) readKept();
  markHomeScreenApp();
  removeServiceWorker();
  startAnalytics();

  // At once, effects too: React would leave them for after the page is painted
  // and may be pressed, with a menu's button not wired yet (popupMenu).
  flushSync(() => {
    if (page.lang === shown && whole) hydrateRoot(root, app);
    else {
      // Only the link knew it is in the other language: its page is drawn anew.
      root.replaceChildren();
      createRoot(root).render(app);
    }
  });
  await taken;

  // 2. The map.
  map.start();
  // As its files come, each in a turn of its own.
  whenIdle(() => behind.draw());
  whenIdle(() => device.start());

  // 3. The rest.
  prepareParts();
  if (interrupted) resume(interrupted.progress);
  // It asks nothing without a sign-in, which the trial has none of.
  if (!import.meta.env.TRIAL) whenIdle(sync);
}
// The trial's own services come first. Not with an await here: their file
// takes modules from this one, and each would wait for the other for good.
if (import.meta.env.TRIAL)
  void import('./simulation').then(({ simulateServices }) => {
    simulateServices();
    void start();
  });
else void start();
