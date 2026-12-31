import '../style.css';
import './runs';
import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { startAnalytics } from '../analytics';
import { whenIdle } from '../dom';
import {
  askedLanguage,
  DEFAULT_LANGUAGE,
  getLanguage,
  isLanguage,
  isTranslated,
  preferredLanguage,
} from '../i18n';
import { resumableNavigation } from '../navigation-resume';
import {
  markHomeScreenApp,
  onlineAttempt,
  removeServiceWorker,
} from '../offline';
import { keepPageScale } from '../page-zoom';
import * as savedRoutes from '../saved-routes';
import { stopTapHoldLoupe } from '../tap-hold';
import { address } from './address';
import { App } from './App';
import { areaOf } from './areas';
import { firstWords, kept } from './first-words';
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

/** Reads the routes and the places kept on this device. */
function readKept(): void {
  void library.start();
  favorites.start();
}

const importSync = () => import('../sync');
const whenOnline = onlineAttempt();
/** Its file comes alone; without a connection, once there is one. */
const sync = (): void =>
  void importSync().then(
    ({ setupSync }) => setupSync(),
    () => whenOnline(sync),
  );

/**
 * Starts the app, in the stages of src/app/startup.ts: all that begins on
 * its own as the page opens begins here.
 */
async function start() {
  // The specs write to the library and to the status line as the app itself
  // would: what they wrote in the page, React would not know of.
  if (import.meta.env.TESTED) Object.assign(window, { savedRoutes, planner });

  // `?lang=` first, then the link's language, then the device's.
  const page = document.documentElement;
  const { hash: link } = location;
  const opensOnPlan = areaOf(location.pathname) === 'plan';
  // What Saved shows; the others ask for it after their first screen.
  if (!opensOnPlan) readKept();
  const wanted = askedLanguage() ?? planner.linkLanguage ?? preferredLanguage();
  let language = wanted;
  // What the first screen shows, where the app's own file is not all of it.
  // Without it that screen is drawn anew, with what there is.
  let whole = true;
  if (isTranslated(language)) {
    const words = loadWords(language).catch(
      () => (language = DEFAULT_LANGUAGE),
    );
    await Promise.all([firstWords(), words]);
  }
  if (!opensOnPlan) await rest.load().catch(() => (whole = false));

  // The other areas and the language work without a connection as soon as the
  // interface answers: a fast device would answer just before their files end.
  if (opensOnPlan) await kept();

  // 1. The interface.
  /** The language of the page's HTML, as src/app/first.ts chose it. */
  const shown = page.lang;
  device.open(isLanguage(shown) ? shown : DEFAULT_LANGUAGE);
  speak(language, false, wanted);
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
  // This device's units and speed wait for the page to be idle (below), or for
  // a route that comes before: its distance and times are written by them. It
  // is heard here first, before the weather and the interface.
  const routed = planner.subscribe(() => {
    if (!planner.snapshot().route) return;
    routed();
    device.start();
  });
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
    (followed, back) => {
      if (!planner.openLink(followed, getLanguage(), back)) return;
      library.forget();
      const language = planner.linkLanguage ?? getLanguage();
      // One that changes nothing leaves the address the language it wants: a
      // route written meanwhile says the one shown.
      const same = language === getLanguage();
      speak(language, false, same ? address.language : language);
    },
  );
  if (opensOnPlan) readKept();
  markHomeScreenApp();
  removeServiceWorker();
  startAnalytics();

  // At once, effects too: React would leave them for after the page is painted
  // and may be pressed, with a menu's button not wired yet (popupMenu).
  window.early?.leave();
  flushSync(() => {
    if (page.lang === shown && whole) hydrateRoot(root, app);
    else {
      // Only the link knew it is in the other language: its page is drawn anew.
      root.replaceChildren();
      createRoot(root).render(app);
    }
  });
  window.early?.press();
  await taken;

  // 2. The map.
  map.start();
  // As its files come, each in a turn of its own.
  whenIdle(() => behind.draw());
  whenIdle(() => {
    // Not again at a first route after it: a speed chosen meanwhile, which a
    // browser may refuse to keep, would be lost.
    routed();
    device.start();
  });

  // 3. The rest.
  prepareParts();
  if (interrupted) resume(interrupted.progress);
  // It asks nothing without a sign-in.
  whenIdle(sync);
}
void start();
