import type { Coord, Route } from './core';
import { labelled, listed, space, t } from './i18n';
import type { IconName } from './icons';
import { weatherPasses } from './route-passes';
import type { PrintedWeather, ShareWeather } from './share-data';
import { calendarDays, speedFromKmh } from './travel-time';
import { distanceUnits, temperatureUnits } from './unit-preferences';
import {
  distanceLabel,
  MISSING,
  precipitationLabel,
  splitUnit,
  temperatureLabel,
  withUnit,
  unitName,
} from './units';
import {
  nearestHour,
  weatherWindow,
  type WeatherForecast,
  type WeatherPoint,
} from './weather';
import type { ForecastRank } from './weather-clusters';
import { classifyWeather, groupWeather, uvCategory } from './weather-risk';
import {
  compassPoint,
  windFlowDirection,
  windRelation,
  windStrength,
  windText,
  type WindLevel,
} from './weather-wind';

/** Open-Meteo WMO interpretation codes; text keys use the normal DOM translator. */
export function weatherDescription(code: number | null): {
  icon: IconName;
  text: string;
} {
  const codes: Record<number, [IconName, string]> = {
    0: ['weather-sun', 'Clear sky'],
    1: ['weather-partly-cloudy', 'Mainly clear'],
    2: ['weather-partly-cloudy', 'Partly cloudy'],
    3: ['weather-cloud', 'Overcast'],
    45: ['weather-fog', 'Fog'],
    48: ['weather-fog', 'Freezing fog'],
    51: ['weather-drizzle', 'Light drizzle'],
    53: ['weather-drizzle', 'Moderate drizzle'],
    55: ['weather-drizzle', 'Dense drizzle'],
    56: ['weather-freezing-rain', 'Freezing drizzle'],
    57: ['weather-freezing-rain', 'Freezing drizzle'],
    61: ['weather-rain', 'Light rain'],
    63: ['weather-rain', 'Moderate rain'],
    65: ['weather-heavy-rain', 'Heavy rain'],
    66: ['weather-freezing-rain', 'Freezing rain'],
    67: ['weather-freezing-rain', 'Freezing rain'],
    71: ['weather-snow', 'Light snow'],
    73: ['weather-snow', 'Moderate snow'],
    75: ['weather-snow', 'Heavy snow'],
    77: ['weather-snow', 'Snow grains'],
    80: ['weather-rain', 'Rain showers'],
    81: ['weather-rain', 'Rain showers'],
    82: ['weather-heavy-rain', 'Heavy rain showers'],
    85: ['weather-snow', 'Snow showers'],
    86: ['weather-snow', 'Snow showers'],
    95: ['weather-thunderstorm', 'Thunderstorm'],
    96: ['weather-hail', 'Thunderstorm with hail'],
    99: ['weather-hail', 'Thunderstorm with hail'],
  };
  const [icon, text] = codes[code ?? -1] ?? ['help', 'Weather unavailable'];
  return { icon, text };
}

/** Alerts the UV line itself carries on a weather card. */
const UV_RISKS = new Set(['Very high UV', 'Extreme UV']);
/** Alerts that mean rain on the way, for the share image's summary. */
const RAIN_RISKS = new Set([
  'Rain risk',
  'Heavy rain',
  'Light rain likely',
  'Thunderstorm',
]);

/** The marker of a card on the map, at the middle sample of its run. */
export interface WeatherMark {
  /** The card it opens. */
  card: string;
  coord: Coord;
  pass: 'outbound' | 'return' | null;
  icon: IconName;
  /** The wind's strength, which the stylesheet colors. */
  strength: WindLevel;
  /** Degrees the wind blows toward, or null. */
  flow: number | null;
  speed: string;
  unit: string;
  label: string;
  /** How it stands among the others where they would overlap. */
  item: ForecastRank;
}
/** One card of Weather, in the interface's language and units. */
export interface WeatherCard {
  id: string;
  severity: number;
  /** The main risk (#215), or light rain likely (#300), else none. */
  badge: string | null;
  heading: string;
  place: string;
  icon: IconName;
  sky: string;
  temperature: string;
  rain: string;
  /** Its strength and relation to the route, and its speed when known. */
  wind: { words: string; speed: string | null };
  /** Only while the sun counts (rounded index 1 or more). */
  uv: { text: string; category: string; alert: boolean } | null;
  /** Other risks than the badge's, the sky's and UV's. */
  risks: string[];
  label: string;
  mark: WeatherMark;
  printed: PrintedWeather;
}

/** "4 km" or "4–9 km": the number of the lowest, the label of the highest. */
function range(
  values: (number | null)[],
  label: (value: number | null) => string,
): string {
  const known = values.filter((v): v is number => v !== null);
  if (!known.length) return label(null);
  const low = Math.min(...known),
    high = Math.max(...known);
  const top = label(high);
  return label(low) === top ? top : `${splitUnit(label(low))[0]}–${top}`;
}

/**
 * The cards of a forecast at the times of passage, and its samples for the
 * share image (#45). Consecutive equivalent samples share a card.
 */
export function weatherCards(
  {
    route,
    points,
    passage,
    departure,
    forecast,
  }: {
    route: Route;
    points: WeatherPoint[];
    /** When the traveler is at each of `points`. */
    passage: number[];
    departure: number;
    forecast: WeatherForecast;
  },
  locale: string,
): { cards: WeatherCard[]; samples: ShareWeather[] } {
  const day = (v: number) =>
    new Date(v).toLocaleDateString(locale, { month: 'short', day: 'numeric' });
  const time = (v: number) =>
    new Date(v).toLocaleString(locale, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  const clock = (v: number) =>
    new Date(v).toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    });
  // A later day: the end time with its day offset, as "23:51–06:23 (+1)".
  const until = (from: number, to: number) => {
    const days = calendarDays(from, to);
    return `${clock(to)}${days ? ` (+${days})` : ''}`;
  };
  // On a road used both ways, each sample names its pass.
  const passes = weatherPasses(route, points);
  const facts = points.map((point, i) => {
    const hour = nearestHour(forecast.hours[i], passage[i]);
    const window = weatherWindow(forecast.hours[i], passage[i]);
    const risks = classifyWeather(window);
    const uvRisk = risks.find((risk) => UV_RISKS.has(risk.text));
    const nearUv = hour.uv === null ? null : Math.round(hour.uv);
    // A UV alert covers the worst hour of the passage window.
    const topUv = uvRisk
      ? Math.round(Math.max(...window.map((h) => h.uv ?? -Infinity)))
      : nearUv;
    return {
      point,
      hour,
      risks,
      uvRisk,
      nearUv,
      topUv,
      weather: weatherDescription(hour.code),
      relation: windRelation(hour.wind, hour.windDirection, point.bearing),
      pass: passes[i],
    };
  });
  const samples = facts.map((f, i) => ({
    time: passage[i],
    distance: f.point.distance,
    temperature: f.hour.temperature,
    icon: f.weather.icon,
    relation: f.relation,
    wind: f.hour.wind,
    rain: f.risks.some((risk) => RAIN_RISKS.has(risk.text)),
  }));
  const groups = groupWeather(
    facts.map((f) => ({
      stop: !!f.point.stop,
      text: f.weather.text,
      severity: f.risks[0]?.severity ?? 0,
      risks: f.risks.map((risk) => risk.text).sort(),
      relation: f.relation,
      uv: f.topUv !== null && f.topUv >= 1 ? uvCategory(f.topUv) : null,
      uvAlert: !!f.uvRisk,
      pass: f.pass,
      temperature: f.hour.temperature,
      probability: f.hour.probability,
      wind: f.hour.wind,
    })),
  );
  const speedUnit = distanceUnits() === 'imperial' ? 'mph' : 'km/h';
  const speedNumber = (kmh: number, digits: number) =>
    speedFromKmh(kmh, distanceUnits()).toLocaleString(locale, {
      maximumFractionDigits: digits,
    });
  const speedLabel = (kmh: number | null) =>
    kmh === null ? null : withUnit(speedNumber(kmh, 1), speedUnit);
  // The date shows on a card only when its day differs from the card
  // before (the departure's day for the first card) (#215).
  let shownDay = new Date(departure).toDateString();
  const cards = groups.map((group): WeatherCard => {
    const first = group[0],
      last = group.at(-1)!;
    const f = facts[first],
      // The marker sits on the middle sample of the run.
      m = facts[group[Math.floor((group.length - 1) / 2)]];
    const { weather, relation, pass, risks, uvRisk } = f;
    const values = (pick: (fact: (typeof facts)[number]) => number | null) =>
      group.map((i) => pick(facts[i]));
    const km = range(
      values((v) => v.point.distance),
      (v) => distanceLabel(v ?? 0, distanceUnits(), locale),
    );
    const passText = pass
      ? ` · ${t(pass === 'return' ? 'Return' : 'Outbound')}`
      : '';
    const severity = risks[0]?.severity ?? 0;
    const main = risks[0]?.text ?? null;
    const id = `weather-point-${first}`;
    const own = new Date(passage[first]).toDateString();
    const date = own === shownDay ? '' : `${day(passage[first])} · `;
    shownDay = own;
    const heading = `${date}${
      first === last
        ? clock(passage[first])
        : `${clock(passage[first])}–${until(passage[first], passage[last])}`
    }`;
    const place = `${km}${passText}`;
    const sky = t(weather.text);
    const temperature = range(
      values((v) => v.hour.temperature),
      (v) => temperatureLabel(v, temperatureUnits(), locale),
    );
    const rain = `${range(
      values((v) => v.hour.probability),
      (v) => `${v ?? MISSING}%`,
    )} · ${range(
      values((v) => v.hour.precipitation),
      (v) => precipitationLabel(v, temperatureUnits(), locale),
    )}`;
    const winds = values((v) => v.hour.wind);
    const wind = {
      words: t(windText(winds, relation)),
      speed: winds.some((v) => v !== null)
        ? range(winds, (v) => speedLabel(v) ?? MISSING)
        : null,
    };
    const windLine = [wind.words, wind.speed].filter(Boolean).join(' · ');
    // With a UV alert the line carries it, from the nearest hour up to the
    // worst one.
    const tops = values((v) => v.topUv).filter((v): v is number => v !== null);
    let uv: WeatherCard['uv'] = null;
    if (tops.length && Math.max(...tops) >= 1) {
      const high = Math.max(...tops);
      const lows = values((v) => v.nearUv ?? v.topUv).filter(
        (v): v is number => v !== null,
      );
      const low = Math.min(...lows, high);
      uv = {
        text: t(
          `UV ${low < high ? `${low}–${high}` : high} · ${uvCategory(high)}`,
        ),
        category: uvCategory(high),
        alert: !!uvRisk,
      };
    }
    const extra = risks
      .filter(
        (risk) =>
          risk.severity > 0 &&
          risk.text !== main &&
          risk.text !== weather.text &&
          !UV_RISKS.has(risk.text),
      )
      .map((risk) => t(risk.text));
    const { hour } = m;
    const flowOf = (h: typeof hour) =>
      h.wind !== null && h.wind >= 1
        ? windFlowDirection(h.windDirection)
        : null;
    const flow = flowOf(hour);
    const when =
      first === last
        ? time(passage[first])
        : `${time(passage[first])}–${until(passage[first], passage[last])}`;
    const markSpeed = speedLabel(hour.wind);
    return {
      id,
      severity,
      badge: main && t(main),
      heading,
      place,
      icon: weather.icon,
      sky,
      temperature,
      rain,
      wind,
      uv,
      risks: extra,
      // What the card shows first comes first, so voice control finds it.
      label: `${main ? `${t(main)} ` : ''}${heading} ${place} · ${listed([t('Show on map'), ...(date ? [] : [day(passage[first])])])} · ${sky} · ${temperature} · ${t('Rain')} ${rain} · ${windLine}${uv ? ` · ${uv.text}` : ''}${
        main
          ? risks
              .slice(1)
              .map((risk) => ` · ${t(risk.text)}`)
              .join('')
          : ` · ${t('No alert')}`
      }`,
      mark: {
        card: id,
        coord: m.point.coord,
        pass: pass ?? null,
        icon: weather.icon,
        strength: windStrength(hour.wind),
        flow: flow?.degrees ?? null,
        speed:
          hour.wind === null
            ? MISSING
            : speedNumber(hour.wind, hour.wind < 100 ? 1 : 0),
        unit: unitName(speedUnit),
        // The speed drawn on it first, so voice control finds it.
        label: `${markSpeed === null ? '' : `${markSpeed} · `}${labelled(t('View weather'), when)} · ${place} · ${sky} · ${t(windText([hour.wind], relation))}${flow ? ` · ${t('Wind toward')}${space()}${t(flow.compass)}` : ''}`,
        item: {
          severity,
          condition: weather.icon,
          headwind: relation === 'Headwind',
          wind: hour.wind,
          point: group.some((i) => !!facts[i].point.stop),
          ...(pass ? { pass } : {}),
        },
      },
      printed: {
        when: heading,
        place,
        sky,
        icon: weather.icon,
        temperature,
        rain,
        wind: windLine,
        from:
          f.hour.wind !== null &&
          f.hour.wind >= 1 &&
          f.hour.windDirection !== null
            ? `from ${compassPoint(f.hour.windDirection)}`
            : '',
        strength: windStrength(hour.wind),
        uv: uv?.text ?? '',
        alerts: [...(main ? [t(main)] : []), ...extra],
        coord: m.point.coord,
        flow: flow?.degrees ?? null,
      },
    };
  });
  return { cards, samples };
}
