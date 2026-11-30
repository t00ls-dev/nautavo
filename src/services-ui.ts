import { byId as $, text } from './dom';
import { getLanguage } from './i18n';
import { openMeteoUsage } from './open-meteo';
import {
  lastRouteSource,
  onServiceChange,
  serviceRecord,
  type ServiceId,
  type ServiceRecord,
} from './service-status';
import { withUnit } from './units';

/**
 * Services in Settings (#51): each group of services with the worst status
 * among them, opened to show each service's address, last result, the
 * requests this page sent and the limit its terms publish. Only what the
 * page already observed: no request of its own, nothing stored.
 */
export interface ServicesDeps {
  /** The address a service is asked at, and whether it is the default. */
  address(id: ServiceId): { url: string; custom: boolean } | null;
}

interface ServiceInfo {
  id: ServiceId;
  name: string;
  /** What a fixed map service draws, shown beside its address. */
  role?: string;
  /** The limit its published terms set, in words. */
  limit: string;
}
const GROUPS: { name: string; services: ServiceInfo[] }[] = [
  {
    name: 'Routes',
    services: [
      { id: 'valhalla', name: 'Valhalla', limit: 'up to 1 per second' },
      { id: 'osrm', name: 'OSRM', limit: 'up to 1 per second' },
    ],
  },
  {
    name: 'Search',
    services: [
      { id: 'photon', name: 'Photon', limit: 'moderate use' },
      { id: 'nominatim', name: 'Nominatim', limit: 'up to 1 per second' },
    ],
  },
  {
    name: 'Weather',
    services: [{ id: 'open-meteo', name: 'Open-Meteo', limit: '' }],
  },
  {
    name: 'Map',
    services: [
      {
        id: 'openfreemap',
        name: 'OpenFreeMap',
        role: 'map',
        limit: 'no limit',
      },
      {
        id: 'terrain',
        name: 'Terrain Tiles',
        role: 'relief',
        limit: 'no published limit',
      },
      {
        id: 'eox',
        name: 'EOX',
        role: 'satellite',
        limit: 'no published limit',
      },
    ],
  },
];

type State = 'idle' | 'ok' | 'warn' | 'error';
const RANK: Record<State, number> = { idle: 0, ok: 1, warn: 2, error: 3 };
function stateOf(record: ServiceRecord): State {
  if (!record.outcome) return 'idle';
  if (record.outcome === 'ok') return 'ok';
  return record.outcome === 'error' ? 'error' : 'warn';
}
const LABELS: Record<NonNullable<ServiceRecord['outcome']>, string> = {
  ok: 'OK',
  error: 'Failed',
  limit: 'Limit',
  offline: 'Offline',
};

const locale = () => (getLanguage() === 'pt' ? 'pt-BR' : 'en');
const clock = (time: number) =>
  new Date(time).toLocaleTimeString(locale(), {
    hour: '2-digit',
    minute: '2-digit',
  });
/** Seconds or minutes left until a usage limit frees up. */
function left(until: number, now: number): string {
  const seconds = Math.max(1, Math.ceil((until - now) / 1000));
  return seconds < 120
    ? withUnit(seconds, 's')
    : withUnit(Math.ceil(seconds / 60), 'min');
}

/** A status as its word and, apart, the time or the wait (not translated). */
function statusParts(record: ServiceRecord, now: number): [string, string] {
  if (!record.outcome || record.at === undefined) return ['Not used', ''];
  const when =
    record.outcome === 'limit' && record.until !== undefined
      ? record.until > now
        ? left(record.until, now)
        : clock(record.at)
      : record.outcome === 'offline'
        ? ''
        : clock(record.at);
  return [LABELS[record.outcome], when];
}
function setStatus(element: HTMLElement, word: string, when: string) {
  element.replaceChildren(
    text('span', word),
    ...(when ? [text('span', ` · ${when}`)] : []),
  );
}
function mark(state: State) {
  const element = document.createElement('span');
  element.className = 'service-mark';
  element.dataset.state = state;
  element.setAttribute('aria-hidden', 'true');
  return element;
}

export function setupServices(deps: ServicesDeps): void {
  const dialog = $<HTMLDialogElement>('settings-dialog');
  const list = $('services-status');
  // Built once; each refresh changes only the text, so open groups stay
  // open and focus stays where it is.
  const refreshers: ((now: number) => void)[] = [];
  for (const group of GROUPS) {
    const details = document.createElement('details');
    details.className = 'service-group';
    const summary = document.createElement('summary');
    const groupMark = mark('idle');
    const groupStatus = document.createElement('span');
    groupStatus.className = 'service-status';
    summary.append(groupMark, text('span', group.name), groupStatus);
    const body = document.createElement('div');
    body.className = 'service-group-body';
    details.append(summary, body);
    list.append(details);

    const rows = group.services.map((service) => {
      const row = document.createElement('div');
      row.className = 'service';
      const status = document.createElement('span');
      status.className = 'service-status';
      const address = document.createElement('span');
      address.className = 'service-detail';
      // The requests sent and the limit the service publishes, apart from
      // the bars of Open-Meteo, which counts coordinates.
      const count = document.createElement('span');
      const usage = document.createElement('span');
      usage.className = 'service-usage';
      usage.append(
        count,
        ...(service.limit
          ? [text('span', ' · '), text('span', service.limit, 'service-limit')]
          : []),
      );
      const detail = document.createElement('span');
      detail.className = 'service-detail service-problem';
      const head = document.createElement('span');
      head.className = 'service-head';
      head.append(text('span', service.name, 'service-name'), status);
      row.append(head, address, usage, detail);
      body.append(row);
      return { service, row, status, address, count, detail };
    });

    // Open-Meteo counts coordinates against the page's budget: one bar per
    // window, as the free API sets its limits.
    const budget =
      group.services[0].id === 'open-meteo'
        ? document.createElement('div')
        : null;
    if (budget) {
      budget.className = 'service-budget';
      body.append(
        budget,
        text(
          'p',
          'Coordinates for weather and elevation on this page, as Open-Meteo counts them; the app stops just below its free limits.',
          'service-note',
        ),
      );
    }
    const routeNote =
      group.name === 'Routes' ? text('p', '', 'service-note') : null;
    if (routeNote) body.append(routeNote);

    refreshers.push((now) => {
      // The group shows its worst status, the latest of equals.
      let worst: State = 'idle';
      let worstAt = -1;
      let worstStatus: [string, string] = ['Not used', ''];
      for (const { service, status, address, count, detail } of rows) {
        const record = serviceRecord(service.id);
        const state = stateOf(record);
        const parts = statusParts(record, now);
        status.dataset.state = state;
        setStatus(status, ...parts);
        const at = record.at ?? -1;
        if (
          RANK[state] > RANK[worst] ||
          (RANK[state] === RANK[worst] && at > worstAt)
        ) {
          worst = state;
          worstAt = at;
          worstStatus = parts;
        }
        const where = deps.address(service.id);
        // A role for the map services; for the others, "custom" only when the
        // address is not the default.
        const note = service.role ?? (where?.custom ? 'custom' : '');
        address.replaceChildren(
          text('span', where ? new URL(where.url).host : ''),
          ...(note ? [text('span', ' · '), text('span', note)] : []),
        );
        count.textContent =
          record.requests === 1
            ? '1 request'
            : `${record.requests.toLocaleString(locale())} requests`;
        detail.textContent =
          record.status !== undefined && record.outcome !== 'ok'
            ? `HTTP ${record.status}`
            : '';
        detail.hidden = !detail.textContent;
        detail.dataset.state = state;
      }
      // A route that came from the fallback router is worth a look even
      // when both answered.
      const route = routeNote ? lastRouteSource() : null;
      if (routeNote) {
        routeNote.textContent = !route
          ? ''
          : route.fallback
            ? `The last route came from ${route.router === 'osrm' ? 'OSRM' : 'Valhalla'}, the fallback.`
            : `The last route came from ${route.router === 'osrm' ? 'OSRM' : 'Valhalla'}.`;
        routeNote.hidden = !route;
        if (route?.fallback && RANK[worst] < RANK.warn) {
          worst = 'warn';
          worstStatus = ['Fallback', ''];
        }
      }
      groupMark.dataset.state = worst;
      groupStatus.dataset.state = worst;
      setStatus(groupStatus, ...worstStatus);
      if (budget)
        budget.replaceChildren(
          ...openMeteoUsage(now).map(({ label, used, limit }) => {
            const row = document.createElement('div');
            row.className = 'service-bar';
            row.dataset.full = String(used >= limit);
            const track = document.createElement('span');
            track.className = 'service-bar-track';
            track.setAttribute('aria-hidden', 'true');
            const fill = document.createElement('span');
            fill.style.width = `${Math.min(100, (used / limit) * 100)}%`;
            track.append(fill);
            row.append(
              text('span', label),
              track,
              text(
                'span',
                `${used.toLocaleString(locale())} / ${limit.toLocaleString(locale())}`,
              ),
            );
            return row;
          }),
        );
    });
  }

  // Refreshed while Settings is open: on each new result, coalesced into one
  // frame, and once a second for the usage-limit countdowns.
  let frame = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const refresh = () => {
    frame = 0;
    const now = Date.now();
    refreshers.forEach((update) => update(now));
  };
  onServiceChange(() => {
    if (dialog.open && !frame) frame = requestAnimationFrame(refresh);
  });
  new MutationObserver(() => {
    clearInterval(timer);
    if (!dialog.open) return;
    refresh();
    timer = setInterval(refresh, 1000);
  }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  refresh();
}
