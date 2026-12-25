import { passageTime, type WeatherPoint } from '../../src/weather';

// What the weather of a route takes, one file, which nothing needs before
// there is a route: react/session/weather-session.ts loads it.

export { weatherForecast } from '../../src/open-meteo';
export {
  forecastInterval,
  refineSamples,
  sampleRoute,
  sampleRouteStops,
  weatherWindow,
} from '../../src/weather';
export { weatherCards } from '../../src/weather-cards';
export { alertKey } from '../../src/weather-risk';

/** When a trip passes each of `points`. */
export const passages = (
  points: WeatherPoint[],
  departure: string,
  speedKmh: number,
) => points.map((point) => passageTime(point, Date.parse(departure), speedKmh));
