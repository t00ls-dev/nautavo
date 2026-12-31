import { track } from '../analytics';
import type { Activity } from '../activity';
import { filename } from '../core';
import { whenIdle } from '../dom';
import { getLanguage, KEPT_AHEAD, languageQuery, locale } from '../i18n';
import type { navigationSwitches } from '../navigation-settings';
import { rest } from './rest';
import { ownName, pointName, routeTitle } from './route-words';
import { activity, analyses, device, map, planner, weather } from './sessions';
import { afterMap } from './startup';
import { loadWords } from './words';

// What loads on its first use, each a module of src/ that draws in dialogs of
// its own, which are outside React (src/app/dialogs/). They ask here for what
// they show of the route.

/** What a part of the page that could not load says. */
export const OFFLINE_PART =
  'This needs a connection. Try again when you are back online.';
/**
 * Loads a part once; one that failed to load is tried again when next used.
 * Plan says that it could not, unless it was `quiet`: loaded ahead, with
 * nobody waiting for it, or for an area that says so itself.
 */
export function onDemand<T>(
  load: () => Promise<T>,
): (quiet?: boolean) => Promise<T | null> {
  let loading: Promise<T> | null = null;
  return (quiet = false) =>
    (loading ??= load()).catch(() => {
      loading = null;
      if (!quiet) planner.say(OFFLINE_PART);
      return null;
    });
}

const state = () => planner.current.state;
const route = () => planner.current.route;
const speedKmh = () => device.speedKmh;
const profile = () => analyses.all?.elevation.profile() ?? null;
const fileName = (extension: Parameters<typeof filename>[2]) =>
  filename(state().points, state().name, extension);
/** The route's link, or null when it is too long to share. */
export function routeLink(): string | null {
  const { link } = planner;
  return (
    link && `${location.origin}/plan${languageQuery(getLanguage())}${link}`
  );
}

type Switches = ReturnType<typeof navigationSwitches>;
/** The switches of the navigation, in Settings and in its own dialogs, once
 * Settings has them. */
export let wireSwitches: (switches: Switches) => void;
const wired = new Promise<Switches>((resolve) => (wireSwitches = resolve));
const navigation = onDemand(() =>
  Promise.all([
    import('./parts/navigation-ui'),
    rest.all().then(() => wired),
  ]).then(([{ setupNavigation }, switches]) =>
    setupNavigation({
      route,
      state,
      speedKmh,
      locale,
      status: (message, error) => planner.say(message, error),
      switches,
      attention: () => {
        const shown = route();
        return (shown && analyses.all?.stretchesOf(shown)) ?? null;
      },
    }),
  ),
);
export const navigate = () => void navigation().then((it) => it?.navigate());
export const simulate = () => void navigation().then((it) => it?.travel());
export const resume = (progress: number) =>
  void navigation().then((it) => it?.offerResume(progress));
/**
 * What the first screen does without, loaded ahead, so it works if the
 * connection drops later. The page asked for its files already
 * (src/app/first.ts): here they run.
 */
export function prepareParts(): void {
  // One that fails is asked for again as it is used, which says so.
  const failed = () => undefined;
  whenIdle(() => {
    void rest.load().catch(failed);
    for (const language of KEPT_AHEAD) void loadWords(language).catch(failed);
  });
  afterMap(() => void navigation(true));
  // Only an imported track is ever compared with the roads.
  const compared = () => {
    if (!planner.snapshot().isImported) return;
    stop();
    planner.prepare();
  };
  const stop = planner.subscribe(compared);
  compared();
}
export function replay(open: Activity, from: HTMLElement): void {
  track('replay_started');
  void navigation().then((it) => it?.replayActivity(open, from));
}

/** Loaded with either sheet, which imports it: not after it. */
const shareMap = () => import('../share-map');
const image = onDemand(() =>
  Promise.all([
    import('./parts/share-image-ui'),
    rest.load(),
    map.settled,
    shareMap(),
  ]).then(([{ setupShareImage }]) =>
    setupShareImage({
      state,
      route,
      speedKmh,
      weather: () => weather.shared,
      profile,
      activity: () => activity.open,
      title: routeTitle,
      placeName: ownName,
      link: routeLink,
      fileName,
      locale,
    }),
  ),
);
export const shareImage = (of: 'route' | 'activity') =>
  void image().then((sheet) => sheet?.open(of));

const printed = onDemand(() =>
  Promise.all([
    import('./parts/print-ui'),
    rest.load(),
    map.settled,
    shareMap(),
  ]).then(([{ setupPrint }]) =>
    setupPrint({
      state,
      route,
      speedKmh,
      weather: () => weather.printed,
      samples: () => weather.shared,
      profile,
      title: routeTitle,
      pointName,
      surface: () => analyses.all?.surfaceOf() ?? null,
      shoulders: () => analyses.all?.shouldersOf() ?? null,
      crossings: () => analyses.all?.crossingsOf() ?? null,
      attention: () => {
        const shown = route();
        return (shown && analyses.all?.attentionOf(shown)) ?? null;
      },
      link: routeLink,
      addDirections: (of) => planner.addDirections(of),
      fileName,
      locale,
    }),
  ),
);
/** The sheet of the printed route, once it was opened. */
let sheet: ReturnType<typeof printed> | null = null;
export const printRoute = () =>
  void (sheet = printed()).then((it) => it?.open());
/** What the printed route can include changed: an open sheet follows. */
const refreshPrint = () => void sheet?.then((it) => it?.refresh());
analyses.onPrintable = refreshPrint;
let { cards } = weather.snapshot();
weather.subscribe(() => {
  const now = weather.snapshot().cards;
  if (now.length && now !== cards) refreshPrint();
  cards = now;
});
