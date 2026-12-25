import { passageTime, type WeatherPoint } from '../weather';

// What the weather of a route takes, one file, which nothing needs before
// there is a route: src/session/weather-session.ts loads it.

export { weatherForecast } from '../open-meteo';
export {
  forecastInterval,
  refineSamples,
  sampleRoute,
  sampleRouteStops,
  weatherWindow,
} from '../weather';
export { weatherCards } from '../weather-cards';
export { alertKey } from '../weather-risk';

/** When a trip passes each of `points`. */
export const passages = (
  points: WeatherPoint[],
  departure: string,
  speedKmh: number,
) => points.map((point) => passageTime(point, Date.parse(departure), speedKmh));
