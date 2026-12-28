import { track } from '../analytics';
import {
  filename,
  generateGpx,
  namedEnds,
  type Route,
  type State,
} from '../core';
import { courseCues, generateFit, generateTcx } from '../course-export';
import { departureOf } from '../departure';
import { missingDirections } from '../directions';
import { t } from '../i18n';
import type { ExportFormat } from '../panel';
import {
  exportFile,
  FIT_DOWNLOAD,
  FIT_TYPES,
  GPX_DOWNLOAD,
  GPX_TYPES,
  TCX_DOWNLOAD,
  TCX_TYPES,
} from '../share-file';
import { notify } from '../snackbar';
import { roleOf } from '../session/planner-session';
import { ownName } from './route-words';
import { analyses, device, planner } from './sessions';

const FILES = {
  gpx: {
    types: GPX_TYPES,
    downloadType: GPX_DOWNLOAD,
    downloaded: 'GPX download started.',
  },
  tcx: {
    types: TCX_TYPES,
    downloadType: TCX_DOWNLOAD,
    downloaded: 'TCX download started.',
  },
  fit: {
    types: FIT_TYPES,
    downloadType: FIT_DOWNLOAD,
    downloaded: 'FIT download started.',
  },
};

/** The route's file. */
function write(
  format: ExportFormat,
  route: Route,
  state: State,
): string | Uint8Array<ArrayBuffer> {
  const { points } = state;
  const ends = namedEnds(points);
  const name = state.name || `${ends[0].name} to ${ends.at(-1)!.name}`;
  // What is recorded or loaded already: a file asks for no elevation.
  const elevations = analyses.exportElevations(route);
  if (format === 'gpx')
    return generateGpx(route, points, name, undefined, elevations);
  const label = (i: number) => t(ownName(i) ?? roleOf(i, points.length));
  // The course starts at the departure, as the planner's times do.
  const departure = Date.parse(departureOf(state) ?? '');
  return (format === 'tcx' ? generateTcx : generateFit)(
    route,
    name,
    courseCues(route, points, label, t),
    {
      speedKmh: device.speedKmh,
      ...(Number.isFinite(departure) ? { date: new Date(departure) } : {}),
      elevations,
    },
  );
}

/** Shares or downloads the route on screen, and says how it went. */
export async function exportRoute(
  format: ExportFormat,
  share: boolean,
  from: HTMLElement,
): Promise<void> {
  const { state, route } = planner.current;
  if (!route) return;
  const course = format !== 'gpx';
  // A track without its turns gets them, as in the itinerary: a course is
  // an explicit use of them.
  if (course) await planner.addDirections(route, true);
  if (planner.current.route !== route) {
    notify({
      kind: 'warning',
      message: 'Not exported: the route changed meanwhile. Export it again.',
      from,
    });
    return;
  }
  const { downloaded, ...types } = FILES[format];
  const result = await exportFile(
    write(format, route, state),
    filename(state.points, state.name, format),
    { share, ...types },
  );
  if (result === 'cancelled') return;
  track('file_exported', { format, kind: course ? 'course' : 'track' });
  if (course && missingDirections(route))
    notify({
      kind: 'error',
      message:
        'Course exported without turns: directions are not available now.',
      from,
    });
  else if (!analyses.exportsElevation(route))
    notify({
      kind: 'warning',
      message:
        result === 'shared'
          ? 'Shared without elevation.'
          : 'Download started, without elevation.',
      from,
    });
  // The share sheet said the rest.
  else if (result === 'downloaded')
    notify({ kind: 'success', message: downloaded, from });
}
