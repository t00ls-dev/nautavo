import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_WEATHER_URL } from '../open-meteo-budget';
import { trackLanguage, trackPreference } from '../analytics';
import { byId } from '../dom';
import { getLanguage, t, type Language } from '../i18n';
import { mapServiceUrl } from '../map-services';
import { navigationSwitches } from '../navigation-settings';
import {
  placementMode,
  rememberPlacementMode,
  type PlacementMode,
} from '../placement-mode';
import { PREFERENCE, writePreference } from '../preferences';
import { defaultPhotonUrl } from '../search';
import { setupServices } from '../services-ui';
import { exportFile, JSON_TYPES, sharesFirst } from '../share-file';
import { notify } from '../snackbar';
import { opensNearMe } from '../default-view';
import {
  chosenDistanceUnits,
  chosenTemperatureUnits,
  detectedUnits,
  type DistanceChoice,
  type TemperatureChoice,
} from '../unit-preferences';
import type { ServiceId } from '../service-status';
import { useArea } from './areas';
import { FileField } from './FileField';
import { takeChosen } from './first-words';
import { Icon } from './Icon';
import { speak } from './language';
import { backup } from './backup';
import { locale } from './locale';
import { wireSwitches } from './on-demand';
import { device, map, planner } from './sessions';
import { useStore, useTaken } from './use-store';

function Section({
  id,
  title,
  className = '',
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`settings-section ${className}`} aria-labelledby={id}>
      <h2 id={id}>{t(title)}</h2>
      {children}
    </section>
  );
}

/** Chooses what was chosen in the field `id` of the page's HTML before React,
 * as one made now. */
function useChosen<Value>(id: string, choose: (value: Value) => void): void {
  const latest = useRef(choose);
  useLayoutEffect(() => {
    latest.current = choose;
  });
  // As React takes the page over: whatever is chosen from then on comes after.
  useLayoutEffect(() => {
    const chosen = takeChosen(id);
    if (chosen !== undefined) latest.current(chosen as Value);
  }, [id]);
}

/** A choice of this device, applied at once: no route is asked for again. */
function Choice<Value extends string>({
  id,
  label,
  value,
  options,
  choose,
}: {
  id: string;
  label: string;
  value: Value;
  options: readonly { value: Value; text: string; lang?: string }[];
  choose: (value: Value) => void;
}) {
  useChosen(id, choose);
  return (
    <div className="settings-row">
      <label htmlFor={id}>{t(label)}</label>
      <select
        id={id}
        value={value}
        onChange={({ target }) => choose(target.value as Value)}
      >
        {options.map(({ value: option, text, lang }) => (
          <option key={option} value={option} lang={lang}>
            {/* A language is written in its own. */}
            {lang ? text : t(text)}
          </option>
        ))}
      </select>
    </div>
  );
}
/** The switches wired by the module of src/ that has their preferences, which
 * hears their own `change`. */
const WIRED = ['nav-notice-setting', 'auto-reroute-setting', 'voice-setting'];
/** One of them. */
const Switch = ({
  id,
  label,
  on = false,
}: {
  id: string;
  label: string;
  on?: boolean;
}) => (
  <label className="check switch-row settings-row">
    <input id={id} type="checkbox" role="switch" defaultChecked={on} />
    <span>
      <span>{t(label)}</span>
    </span>
  </label>
);

function General() {
  // What the device has is not known in the page's HTML.
  const taken = useTaken();
  useStore(device, (view) => view.written);
  const found = taken
    ? detectedUnits()
    : ({ distance: 'metric', temperature: 'celsius' } as const);
  return (
    <Section id="settings-general" title="General">
      <div className="settings-card">
        <Choice<Language>
          id="language"
          label="Language"
          value={getLanguage()}
          options={[
            { value: 'en', text: 'English', lang: 'en' },
            { value: 'pt', text: 'Português', lang: 'pt' },
          ]}
          choose={(language) => {
            trackLanguage(language);
            speak(language, true);
          }}
        />
        <Choice<DistanceChoice>
          id="distance-units"
          label="Distance"
          value={taken ? chosenDistanceUnits() : 'auto'}
          options={[
            {
              value: 'auto',
              text: `Auto (${found.distance === 'imperial' ? 'mi' : 'km'})`,
            },
            { value: 'metric', text: 'Kilometers' },
            { value: 'imperial', text: 'Miles' },
          ]}
          choose={(choice) => {
            device.measure(choice);
            trackPreference('units');
          }}
        />
        <Choice<TemperatureChoice>
          id="temperature-units"
          label="Temperature"
          value={taken ? chosenTemperatureUnits() : 'auto'}
          options={[
            {
              value: 'auto',
              text: `Auto (${found.temperature === 'fahrenheit' ? '°F' : '°C'})`,
            },
            { value: 'celsius', text: 'Celsius' },
            { value: 'fahrenheit', text: 'Fahrenheit' },
          ]}
          choose={(choice) => {
            device.measureTemperature(choice);
            trackPreference('units');
          }}
        />
      </div>
    </Section>
  );
}

function MapAndPoints() {
  const taken = useTaken();
  const [mode, setMode] = useState<PlacementMode>();
  const [near, setNear] = useState<boolean>();
  const openNearMe = (on: boolean) => {
    setNear(on);
    writePreference(PREFERENCE.detectRegion, String(on));
  };
  useChosen('detect-region', openNearMe);
  return (
    <Section id="settings-map" title="Map and points">
      <div className="settings-card">
        <Choice<PlacementMode>
          id="point-placement"
          label="Move points"
          value={mode ?? (taken ? placementMode() : 'loupe')}
          options={[
            { value: 'loupe', text: 'Magnifier' },
            { value: 'crosshair', text: 'Crosshair' },
          ]}
          choose={(chosen) => {
            setMode(chosen);
            rememberPlacementMode(chosen);
            map.rewrite();
          }}
        />
        <label className="check switch-row settings-row">
          <input
            id="detect-region"
            type="checkbox"
            role="switch"
            checked={near ?? (taken ? opensNearMe() : true)}
            onChange={({ target }) => openNearMe(target.checked)}
          />
          <span>
            <span>{t('Open near me')}</span>
          </span>
        </label>
      </div>
    </Section>
  );
}

function Backup() {
  const { text, error } = useStore(backup, (view) => view.message);
  const available = useStore(backup, (view) => view.available);
  /** Takes away a refused backup's notice once the next tap saves one. */
  const refused = useRef<() => void>(() => undefined);
  return (
    <Section id="backup-title" title="Backup" className="settings-backup">
      <div className="settings-card">
        <button
          id="backup-routes"
          className="settings-row"
          type="button"
          disabled={!available}
          onClick={({ currentTarget }) => {
            const file = backup.make();
            if (file === null) {
              refused.current = notify({
                kind: 'error',
                message: 'Backup not saved',
                from: currentTarget,
              });
              return;
            }
            refused.current();
            const day = new Date().toISOString().slice(0, 10);
            void exportFile(file, `nautavo-backup-${day}.json`, {
              share: sharesFirst(),
              types: JSON_TYPES,
              downloadType: 'application/json',
            }).then((result) => {
              // The share sheet said the rest.
              if (result === 'downloaded')
                notify({
                  kind: 'success',
                  message: 'Backup download started.',
                  from: currentTarget,
                });
            });
          }}
        >
          <Icon name="download" />
          {t('Save backup')}
        </button>
        <label className="file-button settings-row">
          <Icon name="import" />
          <span id="restore-label">{t('Import backup')}</span>
          <FileField
            id="restore-routes"
            accept=".json,application/json"
            read={(file) => backup.restore(file)}
          />
        </label>
      </div>
      <p
        id="backup-status"
        className={`hint ${error ? 'error' : ''}`}
        role="status"
      >
        {t(text)}
      </p>
    </Section>
  );
}

/** The address a service is asked at, as Services shows it. */
function addressOf(service: ServiceId): string | null {
  const { state } = planner.current;
  switch (service) {
    case 'valhalla':
    case 'osrm':
    case 'nominatim':
      return state[service];
    case 'photon':
      return defaultPhotonUrl;
    case 'open-meteo':
      return DEFAULT_WEATHER_URL;
    default:
      return mapServiceUrl(service) ?? null;
  }
}

/** Settings: the choices of this device, its backup and the services used. */
export function SettingsArea() {
  const shown = useArea().area === 'settings';
  const wired = useRef<ReturnType<typeof navigationSwitches>>(null);
  useLayoutEffect(() => {
    // They have no undo, and StrictMode runs effects twice in development.
    if (wired.current) return;
    wired.current = navigationSwitches({
      locale,
      screen: byId<HTMLDialogElement>('nav-screen'),
    });
    for (const id of WIRED) {
      const chosen = takeChosen(id);
      if (chosen === undefined) continue;
      const field = byId<HTMLInputElement>(id);
      field.checked = chosen as boolean;
      field.dispatchEvent(new Event('change'));
    }
    wireSwitches(wired.current);
    setupServices({ address: addressOf });
    // Only in a development build (src/dev-mode.ts).
    if (import.meta.env.PREVIEW)
      void import('../dev-settings').then(({ setupDevSettings }) =>
        setupDevSettings(),
      );
  }, []);
  useEffect(() => {
    if (shown) wired.current!.syncSetting();
  }, [shown]);
  return (
    <>
      <General />
      <MapAndPoints />
      <Section id="settings-navigation" title="Navigation">
        <div className="settings-card">
          <Switch id="nav-notice-setting" label="Show the start notice" on />
          <Switch id="auto-reroute-setting" label="Recalculate off route" on />
          <Switch id="voice-setting" label="Speak the directions" />
        </div>
      </Section>
      <Backup />
      <Section
        id="settings-services"
        title="Services"
        className="services-section"
      >
        <div id="services-status" className="settings-card" />
      </Section>
    </>
  );
}
