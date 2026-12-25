import { rememberLanguage, type Language } from '../../src/i18n';
import {
  convertSpeedUnits,
  DEFAULT_SPEED_KMH,
  rememberSpeedKmh,
  storedSpeedKmh,
} from '../../src/travel-time';
import {
  distanceUnits,
  rememberDistanceUnits,
  rememberTemperatureUnits,
  type DistanceChoice,
  type TemperatureChoice,
} from '../../src/unit-preferences';
import type { DistanceUnits } from '../../src/units';
import { Store } from './store';

export interface DeviceView {
  language: Language;
  distance: DistanceUnits;
  /** The traveler's average speed: times, arrival and weather count on it. */
  speedKmh: number;
  /** Another number, another language or units: every text is written again. */
  written: number;
}
/** What the page's HTML shows, which knows no device. */
const ANY_DEVICE: DeviceView = {
  language: 'en',
  distance: 'metric',
  speedKmh: DEFAULT_SPEED_KMH,
  written: 0,
};

/** The choices of this device that the whole interface is written by. */
export class DeviceStore extends Store<DeviceView> {
  constructor() {
    super(ANY_DEVICE);
  }
  /**
   * Reads what is chosen here, or found out of the device: the first use of
   * its time zone takes a moment, which the first screen does not wait for.
   */
  start(): void {
    const distance = distanceUnits();
    const speedKmh = storedSpeedKmh(distance);
    const now = this.snapshot();
    if (distance === now.distance && speedKmh === now.speedKmh) return;
    this.show({ distance, speedKmh, written: now.written + 1 });
  }
  get speedKmh(): number {
    return this.snapshot().speedKmh;
  }
  /** The language `t` now has (react/app/language.ts); `keep` when a person
   * chose it here. */
  speak(language: Language, keep: boolean): void {
    if (keep) rememberLanguage(language);
    const now = this.snapshot();
    if (language !== now.language)
      this.show({ language, written: now.written + 1 });
  }
  /** The page's HTML is written in `language` already, all of it. */
  open(language: Language): void {
    this.first = { ...this.first, language };
    this.show({ language });
  }
  measure(choice: DistanceChoice): void {
    rememberDistanceUnits(choice);
    const { distance: before, speedKmh, written } = this.snapshot();
    const distance = distanceUnits();
    // The speed stays on a notch of the new scale: the default of one system
    // becomes the other's.
    const converted = convertSpeedUnits(speedKmh, before, distance);
    rememberSpeedKmh(converted);
    this.show({ distance, speedKmh: converted, written: written + 1 });
  }
  measureTemperature(choice: TemperatureChoice): void {
    rememberTemperatureUnits(choice);
    this.show({ written: this.snapshot().written + 1 });
  }
  travelAt(speedKmh: number): void {
    rememberSpeedKmh(speedKmh);
    this.show({ speedKmh });
  }
}
