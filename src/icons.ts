import { SVG_NS } from './dom';
const cloud =
  '<path class="weather-cloud-shape" d="M6 14a4 4 0 1 1 .8-7.9A6 6 0 0 1 18.5 7a3.5 3.5 0 0 1-.5 7Z"/>';
const lightning =
  '<path class="weather-lightning" d="m13 14-4 5h4l-1 4 6-7h-4l1-2"/>';
const paths = {
  // Route colorings without an icon of their own elsewhere: the Surface
  // road, the Shoulder road with its edge lines and the Crossings road over
  // water.
  surface: '<path d="M4 21 9 3M20 21 15 3M12 4v2M12 10v3M12 17v3"/>',
  // Avoid unpaved roads (#38): a winding dirt road with loose stones.
  unpaved:
    '<path d="M5 21c1-4 3-6 2-10s1-6 2-8M19 21c-1-4-3-6-2-10s-1-6-2-8M11.5 16v.1M13 10v.1M12 20v.1"/>',
  shoulder: '<path d="M3 21 8 3M21 21 16 3M7.5 21l3-18M16.5 21l-3-18"/>',
  crossings:
    '<path d="M2 8h20M2 12h20M7 12v4M17 12v4M2 20c1.7 0 2.3-1.2 4-1.2s2.3 1.2 4 1.2 2.3-1.2 4-1.2 2.3 1.2 4 1.2 2.3-1.2 4-1.2"/>',
  // Crossings along the route (#39).
  bridge:
    '<path d="M2 15h20M4 15c0-5 3.6-8.5 8-8.5s8 3.5 8 8.5M8 15V9.6M12 15V6.5M16 15V9.6M4 15v4M20 15v4"/>',
  tunnel:
    '<path d="M2 20h20M3 20c0-9 4-15 9-15s9 6 9 15M8 20v-5a4 4 0 0 1 8 0v5"/>',
  ferry:
    '<path d="M4 13h16l-2.5 4h-11ZM7 13V9h10v4M10 9V6h4v3M2 21c1.5 0 2.5-1 4-1s2.5 1 4 1 2.5-1 4-1 2.5 1 4 1 2.5-1 4-1"/>',
  toll: '<rect x="3" y="7" width="7" height="14" rx="1"/><path d="M5.5 11h2M10 13h11M14 12v2M18 12v2M2 21h20"/>',
  gate: '<path d="M4 21V4M20 21V4M4 8h16M4 16h16M4 16 20 8"/>',
  border:
    '<path d="M7 20V4M7 4h10l-2.5 4L17 12H7M2 21h2M8 21h2M14 21h2M20 21h2"/>',
  printer:
    '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7Z"/>',
  scissors:
    '<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="M8.5 8.5 20 18M8.5 15.5 20 6"/>',
  'weather-sun':
    '<circle class="weather-sun-shape" cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  'weather-partly-cloudy':
    '<circle class="weather-sun-shape" cx="8" cy="7" r="3"/><path class="weather-sun-rays" d="M8 1v1M1 7h1m1-5 1 1m8-1-1 1M3 12l1-1"/><path class="weather-cloud-shape" d="M9 19a4 4 0 1 1 1-7.9 5 5 0 0 1 9.5 1 3.5 3.5 0 0 1-1.5 6.9Z"/>',
  'weather-cloud': cloud,
  'weather-fog': cloud + '<path d="M5 18h14M8 22h8"/>',
  'weather-drizzle':
    cloud +
    '<circle class="weather-precipitation" cx="8" cy="18" r=".65" fill="currentColor"/><circle class="weather-precipitation" cx="16" cy="20" r=".65" fill="currentColor"/>',
  'weather-rain':
    cloud + '<path class="weather-precipitation" d="m9 18-1 3m8-3-1 3"/>',
  'weather-heavy-rain':
    cloud +
    '<path class="weather-precipitation" d="m7 17-1 5m7-5-1 5m7-5-1 5"/>',
  'weather-freezing-rain':
    cloud +
    '<path class="weather-precipitation" d="m7 18 4 4m-4 0 4-4m5-1-1 5"/>',
  'weather-snow':
    cloud +
    '<path class="weather-precipitation" d="M12 16v6m-2.6-4.5 5.2 3m-5.2 0 5.2-3"/>',
  'weather-thunderstorm': cloud + lightning,
  'weather-hail':
    cloud +
    lightning +
    '<circle class="weather-precipitation" cx="5" cy="19" r=".65" fill="currentColor"/><circle class="weather-precipitation" cx="20" cy="21" r=".65" fill="currentColor"/>',
  alert: '<path d="m12 3 10 18H2Z M12 9v5m0 3v.1"/>',
  play: '<path d="m8 5 11 7-11 7Z"/>',
  chevron: '<path d="m6 15 6-6 6 6"/>',
  back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  thermometer: '<path d="M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0Z M12 9v7"/>',
  droplet: '<path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Z"/>',
  // Calm on weather maps: a circle around the place, with no arrow.
  'wind-calm': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>',
  wind: '<path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 17h5a2 2 0 1 1-2 2"/>',
  locate:
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  layers: '<path d="m3 7 9-5 9 5-9 5Z M3 12l9 5 9-5 M3 17l9 5 9-5"/>',
  maximize: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  minimize: '<path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/>',
  route:
    '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h9a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h9"/>',
  navigate: '<path d="M12 2 19 21l-7-4-7 4Z"/>',
  home: '<path d="M3 11 12 3l9 8M5 9.5V21h5v-6h4v6h5V9.5"/>',
  work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  // A clipboard: the code just copied.
  paste:
    '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M9 11h6M9 15h4"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9Z"/>',
  volume:
    '<path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  'volume-off':
    '<path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="m16.5 9.5 5 5m0-5-5 5"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  up: '<path d="m5 10 7-7 7 7M12 3v18"/>',
  down: '<path d="m5 14 7 7 7-7M12 21V3"/>',
  info: '<path d="M12 11v6m-1-6h1m-1 6h2"/><circle cx="12" cy="7" r=".5"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  grip: '<path d="M4 8h16M4 12h16M4 16h16"/>',
  undo: '<path d="M3 10h11a6 6 0 0 1 0 12M3 10l5-5m-5 5 5 5"/>',
  redo: '<path d="M21 10H10a6 6 0 0 0 0 12M21 10l-5-5m5 5-5 5"/>',
  sunrise:
    '<path d="M2 20h20M7 20a5 5 0 0 1 10 0M12 3v6M9 6l3-3 3 3M4.5 12.5 6 14M19.5 12.5 18 14"/>',
  sunset:
    '<path d="M2 20h20M7 20a5 5 0 0 1 10 0M12 9V3M9 6l3 3 3-3M4.5 12.5 6 14M19.5 12.5 18 14"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock:
    '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  'maneuver-straight': '<path d="M12 21V4m-5 5 5-5 5 5"/>',
  'maneuver-left': '<path d="M16 21v-8a3 3 0 0 0-3-3H5m4-4-4 4 4 4"/>',
  'maneuver-slight-left': '<path d="M15 21v-7L7 6m0 0h6M7 6v6"/>',
  'maneuver-sharp-left': '<path d="M16 21V5L7 14m0 0h6m-6 0V8"/>',
  'maneuver-uturn': '<path d="M16 21V9a4 4 0 0 0-8 0v9m-4-4 4 4 4-4"/>',
  'maneuver-roundabout':
    '<circle cx="12" cy="9" r="4"/><path d="M12 13v8m3-15 4-3m0 0h-4m4 0v4"/>',
  // Vertically centred in the 24-unit box (5.5 to 18.5).
  summit: '<path d="m3 18.5 7-13 4 6 2-3 5 10Z"/>',
  'slope-down': '<path d="M3 19h18M3 6l18 13"/>',
  'slope-up': '<path d="M3 19h18M3 19 21 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  swap: '<path d="M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3"/>',
  roundtrip:
    '<path d="M4 12a8 8 0 0 1 14-5l2 2m0-4v4h-4m4 3a8 8 0 0 1-14 5l-2-2m0 4v-4h4"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-3-6.2M20 4v4h-4"/>',
  // Lucide refresh-cw (ISC), credited in public/THIRD_PARTY_NOTICES.txt.
  'refresh-cw':
    '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
  // Import backup (#542): a page an arrow enters.
  import:
    '<path d="M7 8V5a2 2 0 0 1 2-2h6l5 5v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-3M14.5 3.5V9H20M2 12h11m0 0-3.5-3.5M13 12l-3.5 3.5"/>',
  // The optional account: My account in the main navigation, its badge and
  // Sign out.
  person:
    '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  // The deletion's sheet: the account, this device, the account's email and
  // what is done.
  cloud:
    '<path d="M7 18a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 18Z"/>',
  phone:
    '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17.5h2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  tick: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  // My account's space on the account: a stack of storage.
  storage:
    '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
  logout:
    '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 16l-4-4 4-4M5 12h11"/>',
  upload: '<path d="M12 20V9m0 0-4 4m4-4 4 4M5 4h14"/>',
  // Moving time on the share image (#45).
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  // The share image (#45): a picture with a mountain and the sun.
  image:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.5" r="1.5"/><path d="m21 16-5-5-9 9"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1m2 3.7a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  share:
    '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.5m-7.6 7 7.6 4.4"/>',
  settings:
    '<path d="M10.2 4.8 10.6 2.5 13.4 2.5 13.8 4.8 15.8 5.7 17.8 4.3 19.7 6.2 18.3 8.2 19.2 10.2 21.5 10.6 21.5 13.4 19.2 13.8 18.3 15.8 19.7 17.8 17.8 19.7 15.8 18.3 13.8 19.2 13.4 21.5 10.6 21.5 10.2 19.2 8.2 18.3 6.2 19.7 4.3 17.8 5.7 15.8 4.8 13.8 2.5 13.4 2.5 10.6 4.8 10.2 5.7 8.2 4.3 6.2 6.2 4.3 8.2 5.7Z"/><circle cx="12" cy="12" r="3"/>',
  /** What's new: a sparkle. */
  news: '<path d="M10 3.5 11.6 8.4 16.5 10 11.6 11.6 10 16.5 8.4 11.6 3.5 10 8.4 8.4Z"/><path d="M18 14v6m-3-3h6"/>',
  sidebar:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  /** From one end of the route to the other, in the summary's heading. */
  right: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  /** Plan in the main navigation: a folded map. */
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2Z"/><path d="M9 4v14M15 6v14"/>',
  /** Save route, and Saved in the main navigation: a bookmark. */
  bookmark: '<path d="M6 3h12v18l-6-4-6 4Z"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  /** Compass needle, filled (see `#nav-compass-button` in style.css). */
  compass:
    '<path class="needle-north" d="M12 1.5 17.5 12h-11Z"/><path class="needle-south" d="M6.5 12h11L12 22.5Z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .5-1.5 1-1.5 2M12 16v1"/>',
  // Recorded activity values (#156).
  heart:
    '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
  cadence: '<circle cx="12" cy="12" r="8"/><path d="m12 12 4-3M12 4v2"/>',
  speed: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 18 4-6"/>',
  power: '<path d="M13 3 6 13h5l-1 8 7-10h-5Z"/>',
} as const;
export type IconName = keyof typeof paths;
/** What an icon draws and is called, for a page that writes its own SVG. */
export const iconParts = (name: IconName) => ({
  html: paths[name],
  className: `button-icon icon-${name}`,
});
export function icon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const { html, className } = iconParts(name);
  svg.setAttribute('class', className);
  svg.innerHTML = html;
  return svg;
}
/** Labels remain English source keys; the existing DOM observer translates them. */
export function iconControl(
  control: HTMLElement,
  name: IconName,
  label: string,
  alwaysIcon = false,
) {
  const caption = document.createElement('span');
  caption.className = 'button-label';
  caption.textContent = label;
  control.replaceChildren(icon(name), caption);
  control.setAttribute('aria-label', label);
  control.setAttribute('title', label);
  control.classList.add('icon-control');
  if (alwaysIcon) control.classList.add('icon-only');
}

/** Center the painted geometry, not the SVG baseline or unused viewBox space. */
export function centerIcon(svg: SVGSVGElement): void {
  // Of a copy in the page: a marker made before the map is there is not.
  const copy = svg.cloneNode(true) as SVGSVGElement;
  Object.assign(copy.style, { position: 'absolute', visibility: 'hidden' });
  document.body.append(copy);
  const box = copy.getBBox();
  copy.remove();
  if (!box.width || !box.height) return;
  const group = document.createElementNS(SVG_NS, 'g');
  group.setAttribute(
    'transform',
    `translate(${(12 - box.x - box.width / 2).toFixed(3)} ${(12 - box.y - box.height / 2).toFixed(3)})`,
  );
  group.append(...Array.from(svg.childNodes));
  svg.append(group);
}
