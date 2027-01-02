import {
  valuesAt,
  type Activity,
  type ActivityValue,
  type Peak,
} from './activity';
import { byId as $, text } from './dom';
import { iconControl, type IconName } from './icons';
import { PREFERENCE, readPreference, writePreference } from './preferences';
import { speedFromKmh } from './travel-time';
import { distanceUnits, temperatureUnits } from './unit-preferences';
import {
  elevationLabel,
  MISSING,
  speedLabel,
  withUnit,
  unitName,
} from './units';

/**
 * The data page of the activity replay (#156), as bike computers show a
 * ride: in the bottom card, a grid of fields, each a short label over a large
 * value and its unit, in fixed places so nothing moves as digits change, and
 * the Values shown menu that picks them. The map above stays clear. The
 * choice is a device preference (`activity-values`, the fields hidden).
 */
type Field = ActivityValue | 'clock';
interface Kind {
  field: Field;
  /** Field label, short as on a bike computer. */
  short: string;
  /** Full name, for the menu and screen readers. */
  label: string;
}
const KINDS: Kind[] = [
  { field: 'speed', short: 'Spd.', label: 'Speed' },
  { field: 'hr', short: 'HR', label: 'Heart rate' },
  { field: 'cadence', short: 'Cad.', label: 'Cadence' },
  { field: 'power', short: 'Pwr.', label: 'Power' },
  { field: 'balance', short: 'L/R', label: 'Power balance' },
  { field: 'altitude', short: 'Alt.', label: 'Altitude' },
  { field: 'grade', short: 'Grd.', label: 'Grade' },
  { field: 'climb', short: 'Climb', label: 'Climb' },
  { field: 'temperature', short: 'Temp.', label: 'Temperature' },
  { field: 'clock', short: 'Clock', label: 'Time of day' },
];
const NAMES = new Set<string>(KINDS.map((k) => k.field));
/** A value's short label and full name, as the data page shows them. */
export const valueKind = (field: Field): Kind =>
  KINDS.find((k) => k.field === field)!;
/** Narrowest field, and below what width fields get tighter, CSS px. */
const FIELD_WIDTH = 80,
  DENSE_WIDTH = 110;
/** The navigation screen's sideways layout (style.css): turning the phone
    lays the fields out again. */
const SIDEWAYS = '(orientation: landscape) and (min-width: 560px)';
/** Hidden until chosen: the page keeps to six fields at first. */
const HIDDEN_BY_DEFAULT: Field[] = ['temperature', 'clock'];

function hiddenFields(): Set<Field> {
  const stored = readPreference(PREFERENCE.activityValues);
  if (stored === null) return new Set(HIDDEN_BY_DEFAULT);
  return new Set(stored.split(',').filter((v): v is Field => NAMES.has(v)));
}

/** The unit a value is shown in, with the device's units. */
function unitOf(value: ActivityValue): string {
  const imperial = distanceUnits() === 'imperial';
  switch (value) {
    case 'speed':
      return imperial ? 'mph' : 'km/h';
    case 'hr':
      return 'bpm';
    case 'cadence':
      return 'rpm';
    case 'power':
      return 'W';
    case 'temperature':
      return temperatureUnits() === 'fahrenheit' ? '°F' : '°C';
    case 'balance':
    case 'grade':
      return '%';
    default:
      return imperial ? 'ft' : 'm';
  }
}
/**
 * A recorded value (speed in m/s) in the device's units, as a whole number
 * with the language's digit grouping, as every other label in Nautavo.
 */
function valueLabel(value: ActivityValue, raw: number, locale: string): string {
  const imperial = distanceUnits() === 'imperial';
  const whole = (n: number) => Math.round(n).toLocaleString(locale);
  switch (value) {
    case 'speed':
      return whole(speedFromKmh(raw * 3.6, distanceUnits()));
    case 'temperature':
      return whole(
        temperatureUnits() === 'fahrenheit' ? (raw * 9) / 5 + 32 : raw,
      );
    case 'balance': {
      // Left / right, as bike computers write it.
      const left = Math.round(raw);
      return `${left}/${100 - left}`;
    }
    case 'grade':
      return `${raw > 0.5 ? '+' : ''}${whole(raw)}`;
    case 'altitude':
    case 'climb': {
      const height = whole(imperial ? raw * 3.280839895 : raw);
      return value === 'climb' ? `+${height}` : height;
    }
    default:
      return whole(raw);
  }
}

/** The icon of each highest value, on the map and in the replay's notices. */
export const PEAK_ICONS: Record<Peak['kind'], IconName> = {
  speed: 'speed',
  hr: 'heart',
  cadence: 'cadence',
  power: 'power',
  altitude: 'summit',
};
/**
 * A highest value as its label on the map and its replay notice show it:
 * speed with one decimal, in the device's units.
 */
export function peakLabel(peak: Peak, locale: string): string {
  const units = distanceUnits();
  if (peak.kind === 'speed') return speedLabel(peak.value, units, locale);
  if (peak.kind === 'altitude')
    return elevationLabel(peak.value, units, locale);
  return withUnit(valueLabel(peak.kind, peak.value, locale), unitOf(peak.kind));
}

/**
 * A time of day as its field shows it: the number, and AM or PM apart, before
 * it where the language writes it there.
 */
export function clockReading(time: number, locale: string) {
  const parts = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(time);
  const period = parts.findIndex((part) => part.type === 'dayPeriod');
  return {
    number: parts
      .filter((_, i) => i !== period)
      .map((part) => part.value)
      .join('')
      .trim(),
    period: parts[period]?.value ?? '',
    periodFirst:
      period >= 0 && period < parts.findIndex((part) => part.type === 'hour'),
  };
}

export function activityValues(locale: () => string, onChange: () => void) {
  const page = $('nav-activity'),
    button = $<HTMLButtonElement>('nav-values'),
    menu = $('nav-values-menu');
  iconControl(button, 'settings', 'Values shown', true);
  let cells = new Map<Field, HTMLElement>();

  function setMenu(open: boolean) {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector<HTMLElement>('input')?.focus();
  }
  button.onclick = () => setMenu(menu.hidden !== false);
  // A press anywhere else closes the menu; Escape too, before the screen.
  document.addEventListener('pointerdown', (event) => {
    const target = event.target as Element | null;
    if (!menu.hidden && !target?.closest('#nav-values-menu, #nav-values'))
      setMenu(false);
  });
  // Turning the phone lays the fields out again, also while paused.
  matchMedia(SIDEWAYS).addEventListener('change', onChange);
  menu.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    setMenu(false);
    button.focus();
  });

  /** Sets up the fields and menu for the values an activity has. */
  function build(activity: Activity) {
    const kinds = KINDS.filter((k) =>
      k.field === 'speed' || k.field === 'clock'
        ? true
        : k.field === 'altitude' || k.field === 'climb' || k.field === 'grade'
          ? !!activity.altitude
          : !!activity.values[k.field],
    );
    cells = new Map();
    page.replaceChildren(
      ...kinds.map((k) => {
        const cell = document.createElement('div');
        cell.className = `nav-activity-value nav-activity-${k.field}`;
        cell.setAttribute('role', 'group');
        cell.setAttribute('aria-label', k.label);
        const reading = document.createElement('span');
        reading.className = 'nav-activity-reading';
        reading.append(
          text('b', MISSING),
          text('small', k.field === 'clock' ? '' : unitName(unitOf(k.field))),
        );
        cell.append(text('span', k.short, 'nav-activity-label'), reading);
        cells.set(k.field, cell);
        return cell;
      }),
    );
    const hidden = hiddenFields();
    // Checkboxes as in Layers and analyses' Route marks.
    menu.replaceChildren(
      ...kinds.map((k) => {
        const wrapper = document.createElement('label');
        wrapper.className = 'check';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('role', 'menuitemcheckbox');
        input.checked = !hidden.has(k.field);
        input.setAttribute('aria-checked', String(input.checked));
        input.onchange = () => {
          const now = hiddenFields();
          if (input.checked) now.delete(k.field);
          else now.add(k.field);
          // Stored even when empty, so the default does not come back.
          writePreference(PREFERENCE.activityValues, [...now].join(','));
          input.setAttribute('aria-checked', String(input.checked));
          onChange();
        };
        wrapper.append(input, text('span', k.label));
        return wrapper;
      }),
    );
    button.hidden = false;
  }

  /** The fields at a recorded time, in the places the traveler keeps. */
  function render(activity: Activity, time: number) {
    const values = valuesAt(activity, time);
    const hidden = hiddenFields();
    const shownCells: HTMLElement[] = [];
    for (const [field, cell] of cells) {
      cell.hidden = hidden.has(field);
      if (cell.hidden) continue;
      shownCells.push(cell);
      let shown: string,
        label: string,
        labelFirst = false;
      if (field === 'clock') {
        // AM or PM is the unit, so the time fits its column.
        ({
          number: shown,
          period: label,
          periodFirst: labelFirst,
        } = clockReading(time, locale()));
      } else {
        const raw = values[field];
        shown = raw === undefined ? MISSING : valueLabel(field, raw, locale());
        // A value not known yet, such as the grade over the first 50 m,
        // shows the hyphen alone.
        label = shown === MISSING ? '' : unitName(unitOf(field));
      }
      const unit = cell.querySelector('small');
      if (unit && unit.textContent !== label) unit.textContent = label;
      const number = cell.querySelector('b')!;
      if (number.textContent !== shown) number.textContent = shown;
      // The language may change with the fields standing.
      if (unit && (unit.nextElementSibling === number) !== labelFirst)
        number[labelFirst ? 'before' : 'after'](unit);
    }
    // As few lines as the width allows (a field needs about 80 px, four at
    // most), the fields shared evenly among them.
    const most = Math.min(
      4,
      Math.max(2, Math.floor(page.clientWidth / FIELD_WIDTH)),
    );
    const count = shownCells.length;
    const lines = Math.ceil(count / most) || 1;
    const columns = Math.ceil(count / lines) || 1;
    page.style.setProperty('--columns', String(columns));
    page.classList.toggle('dense', page.clientWidth / columns < DENSE_WIDTH);
    // Lines hold `columns` fields or, the last ones, one less; each line's
    // fields share its width equally, so no empty place shows.
    const shorter = lines * columns - count;
    const tracks = shorter ? columns * (columns - 1) : columns;
    const full = count - shorter * (columns - 1);
    page.style.setProperty('--tracks', String(tracks));
    shownCells.forEach((cell, i) => {
      cell.style.gridColumn = `span ${tracks / (i < full ? columns : columns - 1)}`;
    });
    page.hidden = !count;
  }

  function end() {
    setMenu(false);
    button.hidden = true;
    page.hidden = true;
    page.replaceChildren();
    menu.replaceChildren();
    cells = new Map();
  }

  return { build, render, end };
}
