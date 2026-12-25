import type { StyleSpecification } from 'maplibre-gl';
import { mapService, STYLE_URL } from './map-services';
import { countRequest, reportFailure, reportResponse } from './service-status';

const styles = new Map<string, Promise<StyleSpecification | null>>();
/** The OpenFreeMap style, fetched once per page without credentials. */
export function fetchStyle(
  url = STYLE_URL,
): Promise<StyleSpecification | null> {
  let style = styles.get(url);
  if (!style) {
    const service = mapService(url);
    if (service) countRequest(service);
    style = fetch(url, { credentials: 'omit' })
      .then((response) => {
        if (service) reportResponse(service, response);
        return response.ok
          ? (response.json() as Promise<StyleSpecification>)
          : null;
      })
      .catch(() => {
        if (service) reportFailure(service);
        return null;
      });
    // A failed load is asked again next time, not remembered.
    void style.then((value) => {
      if (!value) styles.delete(url);
    });
    styles.set(url, style);
  }
  return style.then((value) => (value ? structuredClone(value) : null));
}
