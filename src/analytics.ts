// Usage analytics (PostHog, EU cloud, cookieless): how often each feature is
// used, never what for. Only the events in `EVENTS` leave the page, each with
// only its listed properties and values; `beforeSend` rebuilds every event
// from those lists and the SDK properties in `SDK_PROPERTIES`, and every URL
// is cut to the address and `?lang=`, since the route lives in the address's
// hash. Nothing is stored on the device (`cookieless_mode: 'always'`), nobody
// is identified (`person_profiles: 'never'`; `identify()` and `alias()` are
// never called), and there is no autocapture or session replay.
// The key is a build secret (config/profile.ts): without it this module is a
// no-op, and the build leaves the SDK out.
import type {
  CaptureResult,
  PostHog,
  PostHogConfig,
  Properties,
} from 'posthog-js/dist/module.slim.no-external';
import { whenIdle } from './dom';

/** PostHog's EU cloud; the security headers allow it only with the key. */
export const ANALYTICS_HOST = 'https://eu.i.posthog.com';

const LANGUAGES = ['en', 'pt'] as const;

/** Every event that may be sent, with each property's allowed values. */
const EVENTS = {
  $pageview: {},
  route_planned: { points: ['2', '3-5', '6+'] },
  track_imported: { format: ['gpx', 'fit', 'tcx'] },
  file_exported: {
    format: ['gpx', 'tcx', 'fit'],
    kind: ['track', 'course'],
  },
  route_printed: {},
  route_shared: {},
  replay_started: {},
  navigation_started: {},
  preferences_changed: {
    setting: [
      'prefer_main_roads',
      'avoid_unpaved',
      'speed',
      'departure',
      'units',
    ],
  },
  language_changed: { language: LANGUAGES },
  // The optional account: what was done, never who or with what address.
  account_used: {
    action: ['signed_in', 'signed_out', 'exported', 'deleted'],
  },
} as const satisfies Record<string, Record<string, readonly string[]>>;

type Events = typeof EVENTS;
type EventName = Exclude<keyof Events, '$pageview'>;
type EventProperties<E extends keyof Events> = {
  [P in keyof Events[E]]: Events[E][P] extends readonly string[]
    ? Events[E][P][number]
    : never;
};
type Setting = EventProperties<'preferences_changed'>['setting'];

/**
 * The SDK's own properties that are kept: what is needed to count a visit
 * without cookies (the server's daily hash reads the browser and host) and
 * the browser, system and screen. Any other, such as the page title or a
 * property a later SDK adds, is dropped.
 */
const SDK_PROPERTIES = [
  'token',
  'distinct_id',
  '$cookieless_mode',
  '$process_person_profile',
  '$is_identified',
  '$device_id',
  '$insert_id',
  '$time',
  '$lib',
  '$lib_version',
  '$sdk_dist_channel',
  '$config_defaults',
  '$pageview_id',
  '$browser_type',
  '$raw_user_agent',
  '$browser',
  '$browser_version',
  '$os',
  '$os_version',
  '$device_type',
  '$browser_language',
  '$browser_language_prefix',
  '$timezone',
  '$timezone_offset',
  '$screen_width',
  '$screen_height',
  '$viewport_width',
  '$viewport_height',
  '$host',
  '$referring_domain',
];

/** A page's address as analytics see it: the origin and the path, with
 * `?lang=` when it names a language; never the hash (the route) or any other
 * parameter. */
export function cleanUrl(href: string): string {
  const url = new URL(href);
  const lang = url.searchParams.get('lang');
  const language = LANGUAGES.find((name) => name === lang);
  return url.origin + url.pathname + (language ? `?lang=${language}` : '');
}

/** The referrer: `$direct`, a page of this site as `cleanUrl` gives it, or
 * only the origin of another site. */
function cleanReferrer(referrer: unknown): string {
  if (typeof referrer !== 'string' || !URL.canParse(referrer)) return '$direct';
  const url = new URL(referrer);
  return url.origin === location.origin ? cleanUrl(referrer) : url.origin;
}

const isEvent = (name: string): name is keyof Events =>
  Object.hasOwn(EVENTS, name);

/**
 * The event as it may leave the page, or null when it is not in `EVENTS` or a
 * property is missing or outside its values: the SDK's kept properties, the
 * event's own and the clean URLs, nothing else.
 */
export function beforeSend(result: CaptureResult | null): CaptureResult | null {
  if (!result || !isEvent(result.event)) return null;
  const properties: Properties = {};
  for (const name of SDK_PROPERTIES)
    if (name in result.properties) {
      const value: unknown = result.properties[name];
      properties[name] = value;
    }
  const allowed: Record<string, readonly string[]> = EVENTS[result.event];
  for (const [name, values] of Object.entries(allowed)) {
    const value: unknown = result.properties[name];
    if (typeof value !== 'string' || !values.includes(value)) return null;
    properties[name] = value;
  }
  const url = cleanUrl(location.href);
  properties.$current_url = url;
  properties.$pathname = new URL(url).pathname;
  properties.$referrer = cleanReferrer(result.properties.$referrer);
  const { uuid, event, timestamp } = result;
  return timestamp
    ? { uuid, event, properties, timestamp }
    : { uuid, event, properties };
}

/** The SDK's settings: the decided privacy settings, and every feature that
 * would load a script, ask for remote settings or capture on its own off. */
const CONFIG: Partial<PostHogConfig> = {
  api_host: ANALYTICS_HOST,
  cookieless_mode: 'always',
  person_profiles: 'never',
  autocapture: false,
  capture_pageview: false,
  capture_pageleave: false,
  disable_session_recording: true,
  disable_surveys: true,
  disable_external_dependency_loading: true,
  advanced_disable_flags: true,
  capture_performance: false,
  capture_exceptions: false,
  capture_heatmaps: false,
  capture_dead_clicks: false,
  save_campaign_params: false,
  before_send: beforeSend,
};

type Capture = (event: keyof Events, properties?: Properties) => void;
/** The SDK's capture once it is ready; events before that wait here. */
let capture: Capture | undefined;
let waiting: [keyof Events, Properties | undefined][] | undefined;
/** Events kept while the SDK loads; a page that sends more drops the rest. */
const WAITING_LIMIT = 20;

/** The page view of Help or What's new shown as an area of the planner, under
 * its own address, as when it is opened on its own. */
export function trackPage(): void {
  capture?.('$pageview');
}

/** Starts the SDK with `key` and sends the page view and any waiting event. */
function initAnalytics(posthog: PostHog, key: string): void {
  posthog.init(key, CONFIG);
  capture = (event, properties) => void posthog.capture(event, properties);
  capture('$pageview');
  for (const [event, properties] of waiting ?? []) capture(event, properties);
  waiting = undefined;
}

/**
 * Loads the analytics after the page, when the build has the key; without it
 * nothing is loaded or sent, and `track` does nothing.
 */
export function startAnalytics(): void {
  const key = import.meta.env.VITE_PUBLIC_POSTHOG_KEY;
  if (!key) return;
  waiting = [];
  whenIdle(() => {
    import('posthog-js/dist/module.slim.no-external')
      .then(({ posthog }) => initAnalytics(posthog, key))
      .catch(() => {
        waiting = undefined;
      });
  });
}

/** Sends a listed event with its listed properties. */
export function track<E extends EventName>(
  event: E,
  ...[properties]: keyof Events[E] extends never ? [] : [EventProperties<E>]
): void {
  if (capture) capture(event, properties);
  else if (waiting && waiting.length < WAITING_LIMIT)
    waiting.push([event, properties]);
}

/** A preference changed by the user: its name only, never its value. */
export const trackPreference = (setting: Setting): void =>
  track('preferences_changed', { setting });

/** The interface language chosen by the user, which `language_changed`
 * alone carries. */
export function trackLanguage(language: string): void {
  const chosen = LANGUAGES.find((name) => name === language);
  if (chosen) track('language_changed', { language: chosen });
}

/** The number of route points as a range, never the exact count. */
export const pointsRange = (points: number): '2' | '3-5' | '6+' =>
  points >= 6 ? '6+' : points >= 3 ? '3-5' : '2';
