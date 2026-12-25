import { popupMenu } from './popup-menu';
import type { PlannerMap } from './planner-map';
import { type IconName, icon, iconControl } from './icons';
import { byId as $, measureApart, text } from './dom';
import { sharesFirst } from './share-file';
import {
  PREFERENCE,
  readPreference,
  readSession,
  SESSION,
  writePreference,
  writeSession,
} from './preferences';
import { swallowNextClick } from './touch-click';

/**
 * The phone layout: a narrow screen, or a short one (a phone in landscape),
 * where the route panel is a sheet over the map; the same queries are in
 * `style.css`.
 */
export const COMPACT = '(max-width: 759px), (max-height: 500px)';
export const compactLayout = (): boolean => matchMedia(COMPACT).matches;
/** A phone in landscape: the sheet is a panel on the left, never dragged (#252). */
const SIDE_SHEET = '(orientation: landscape) and (max-height: 500px)';
/** The route panel beside the map, on a phone held sideways. */
export const sideSheet = (): boolean => matchMedia(SIDE_SHEET).matches;
/** The open sheet covers the map: showing a place there closes it first. */
export const sheetCoversMap = (): boolean => compactLayout() && !sideSheet();
/** A phone held sideways under 375 px tall (#252). */
export const lowLandscape = (): boolean =>
  matchMedia('(orientation: landscape) and (max-height: 374px)').matches;
/**
 * A phone held upright, where menus over the route panel (Layers and analyses, #308,
 * and Export) open as sheets from the bottom of the screen.
 */
export const uprightPhone = (): boolean =>
  matchMedia('(max-width: 759px) and (min-height: 501px)').matches;
/**
 * Export over a dimmed page: a sheet from the bottom on a phone held
 * upright, a card over the route panel on one held sideways.
 */
export const exportOverPage = (): boolean => uprightPhone() || sideSheet();
/** Height of the map left in view above the bottom sheet, in pixels. */
export function visibleMapHeight(container: HTMLElement): number {
  const box = container.getBoundingClientRect();
  if (!sheetCoversMap()) return box.height;
  const top = $('sheet').getBoundingClientRect().top - box.top;
  return Math.min(box.height, Math.max(0, top));
}

type SheetSize = 'half' | 'full';
/** Snap heights of the open sheet; the same numbers are in `style.css`. */
function sheetHeights(): Record<SheetSize, number> {
  // The planner's height: the screen's, less the main navigation's bar.
  const view = $('sheet').parentElement!.clientHeight;
  // `--safe-top` as the stylesheet resolves it: the status strip is that tall.
  const safeTop =
    document.querySelector('.top-edge')?.getBoundingClientRect().height ?? 0;
  return {
    half: Math.min(0.55 * view, Math.max(276, view - 310)),
    full: view - 60 - safeTop,
  };
}
const DRAG_THRESHOLD = 8;
/** Inside the panel, what keeps its own drag rather than moving the sheet. */
const OWN_GESTURES =
  'input, textarea, select, [contenteditable="true"], .point-grip, .chart-frame, .switch-row';

/**
 * The route panel around the map: a sidebar on wide screens and a bottom
 * sheet on phones. The sheet is closed (status and export actions only), half
 * or full height; the handle toggles it and can be dragged between heights.
 * Also the panel's icons and the More actions disclosure.
 */
export function setupPanel(map: PlannerMap): void {
  iconControl($('add'), 'plus', 'Add stop');
  iconControl($('reverse'), 'swap', 'Reverse');
  iconControl($('roundtrip'), 'roundtrip', 'Round trip');
  iconControl($('calculate'), 'refresh', 'Calculate route');
  iconControl($('cancel-route'), 'close', 'Cancel');
  // The Export menu (#301): one route file in the chosen format, the link,
  // the image and the printed route. Touch devices that can share files
  // share them instead (main.ts).
  const shares = sharesFirst();
  const exportIcon = shares ? 'share' : 'download';
  iconControl($('download'), exportIcon, shares ? 'Share GPX' : 'Download GPX');
  // Courses with their turns, for GPS devices and watches (#288).
  iconControl(
    $('download-tcx'),
    exportIcon,
    shares ? 'Share TCX with turns' : 'Download TCX with turns',
  );
  iconControl(
    $('download-fit'),
    exportIcon,
    shares ? 'Share FIT with turns' : 'Download FIT with turns',
  );
  // Beside the route file's download, its icon only: the name stays whole.
  iconControl($('share-file'), 'share', 'Share', true);
  const exportRow = (
    id: string,
    name: IconName,
    label: string,
    note: string,
  ) => {
    const control = $(id);
    iconControl(control, name, label);
    control
      .querySelector('.button-label')!
      .replaceChildren(text('span', label), text('span', note, 'export-note'));
  };
  exportRow('share', 'link', 'Copy link', 'Recalculated when opened');
  $('share').title = 'Copy route link';
  exportRow(
    'share-image',
    'image',
    'Route image',
    'For messages and social media',
  );
  exportRow(
    'print-route',
    'printer',
    'Print route',
    'A booklet or pocket book, as a PDF',
  );
  iconControl($('close-export'), 'close', 'Close', true);
  setupExportFormat();
  iconControl($('save-route'), 'bookmark', 'Save route');
  iconControl($('export'), exportIcon, 'Export');
  // Import, always in the action bar (an icon; its input carries the name).
  document.querySelector('.import-button')!.prepend(icon('upload'));
  // The road options' switches (#38), each with the road it keeps to.
  $('prefer').after(icon('surface'));
  $('avoid-unpaved').after(icon('unpaved'));
  // The closed trip line starts with a clock (#303).
  $('trip-line').before(icon('clock'));
  // Simulate route replays it, as the replay's own play button shows: its
  // words on wide screens; beside Navigate on phones, Simulate or its icon.
  // Every accessible name starts with the visible label, so voice control
  // finds it by what it shows (#217); the tooltip says more.
  iconControl($('travel-route'), 'play', 'Simulate route');
  $('travel-route').append(text('span', 'Simulate', 'button-label-short'));
  iconControl($('navigate'), 'navigate', 'Navigate');
  $('navigate').title = 'Start navigation';
  fitRouteActions();

  const sheet = $('sheet'),
    handle = $('panel-toggle'),
    panel = $('route-panel');
  // Wide screens show the toggle as an icon in the sidebar header.
  handle.append(icon('sidebar'));
  handle.title = 'Route panel';
  let open = true,
    size: SheetSize = 'half';
  open = readSession(SESSION.panelOpen) !== 'false';
  if (readSession(SESSION.panelSize) === 'full') size = 'full';
  /** The height a focused point field raised the sheet from (#204). */
  let raisedFrom: SheetSize | null = null;
  let lowerTimer = 0;
  // Called when the traveler moves the sheet: their height wins.
  const remember = () => {
    raisedFrom = null;
    writeSession(SESSION.panelOpen, String(open));
    writeSession(SESSION.panelSize, size);
  };
  const layout = () => {
    document.body.classList.toggle('panel-closed', !open);
    document.body.classList.toggle('sheet-full', open && size === 'full');
    panel.hidden = !open;
    handle.setAttribute('aria-expanded', String(open));
    requestAnimationFrame(() => map.resize());
  };
  new ResizeObserver(() => {
    document.body.style.setProperty(
      '--sheet-height',
      `${sheet.getBoundingClientRect().height}px`,
    );
    // The height just measured is the closed sheet's: the route legend
    // waits for it before showing beside the map credits (style.css).
    document.body.classList.toggle(
      'sheet-measured-closed',
      document.body.classList.contains('panel-closed'),
    );
  }).observe(sheet);

  const toggle = () => {
    open = !open;
    remember();
    layout();
  };
  // Dragging the handle resizes the sheet; a press without movement toggles
  // it on release. Browsers may drop the click of a tap that follows a drag
  // (tap suppression after a fling), so taps do not rely on `click`.
  // `closed` is the closed sheet's height, the lowest a drag takes it.
  type Drag = { y: number; height: number; closed: number; moved: boolean };
  let drag: (Drag & { id: number }) | null = null;
  let pointerToggle = -Infinity;
  const sheetDrags = () => compactLayout() && !sideSheet();
  const startDrag = (y: number): Drag => ({
    y,
    height: sheet.getBoundingClientRect().height,
    closed: 0,
    moved: false,
  });
  /** The closed sheet's height: its handle, as it reads closed, and the
   * actions. Only while dragging, when the sheet has a height of its own. */
  const closedHeight = () => {
    const { classList } = document.body;
    const closed = classList.contains('panel-closed');
    classList.add('panel-closed');
    const height =
      handle.getBoundingClientRect().height +
      $('action-bar').getBoundingClientRect().height;
    classList.toggle('panel-closed', closed);
    return height;
  };
  /** Follows the finger once it has moved; false while it has not. */
  const followDrag = (move: Drag, y: number, capture: () => void) => {
    const dy = move.y - y;
    if (!move.moved) {
      if (Math.abs(dy) < DRAG_THRESHOLD) return false;
      move.moved = true;
      capture();
      // The panel shows while the sheet follows the finger.
      document.body.classList.add('sheet-dragging');
      sheet.style.height = `${move.height}px`;
      move.closed = closedHeight();
      panel.hidden = false;
    }
    const height = Math.min(sheetHeights().full, move.height + dy);
    sheet.style.height = `${height}px`;
    document.body.classList.remove('panel-closed');
    // At its lowest, and where the open sheet's parts would no longer fit, it
    // looks as it does closed, so its actions never go under the navigation.
    if (height <= move.closed || sheet.scrollHeight > sheet.clientHeight) {
      document.body.classList.add('panel-closed');
      sheet.style.height = `${move.closed}px`;
    }
    return true;
  };
  /** Settles a moved sheet on the nearest height: closed, half or full. */
  const settle = ({ closed }: Drag) => {
    const height = sheet.getBoundingClientRect().height;
    const { half, full } = sheetHeights();
    sheet.style.height = '';
    document.body.classList.remove('sheet-dragging');
    open = height > Math.max(half / 2, closed + DRAG_THRESHOLD);
    if (open) size = height > (half + full) / 2 ? 'full' : 'half';
    remember();
    layout();
  };
  handle.addEventListener('pointerdown', (event) => {
    if (!sheetDrags() || event.button > 0) return;
    drag = { id: event.pointerId, ...startDrag(event.clientY) };
  });
  handle.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    followDrag(drag, event.clientY, () =>
      handle.setPointerCapture(event.pointerId),
    );
  });
  const release = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const ended = drag;
    drag = null;
    // Any click that follows this press belongs to it.
    pointerToggle = event.timeStamp;
    if (!ended.moved) {
      if (event.type === 'pointerup') {
        toggle();
        // The sheet just moved: the click that follows would land on the
        // map or the panel now under the finger.
        swallowNextClick();
      }
      return;
    }
    settle(ended);
  };
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  handle.addEventListener('click', (event) => {
    // Keyboard and programmatic clicks have no pointer press before them.
    if (event.detail > 0 && event.timeStamp - pointerToggle < 1000) return;
    toggle();
  });
  // The whole panel drags the sheet too, by touch, so the finger need not
  // find the handle: a vertical drag that would not scroll the panel, that
  // is upward while the sheet is below full height, or downward with the
  // panel at its top. Fields, sliders, the points' grips and the charts keep
  // their own gestures, and a sideways drag stays the browser's.
  let touchDrag: (Drag & { id: number; x: number; sheet?: boolean }) | null =
    null;
  panel.addEventListener(
    'touchstart',
    (event) => {
      touchDrag = null;
      const [touch] = event.touches;
      if (event.touches.length !== 1 || !touch || !sheetDrags()) return;
      if (event.target instanceof Element && event.target.closest(OWN_GESTURES))
        return;
      touchDrag = {
        id: touch.identifier,
        x: touch.clientX,
        ...startDrag(touch.clientY),
      };
    },
    { passive: true },
  );
  panel.addEventListener(
    'touchmove',
    (event) => {
      const touch = [...event.changedTouches].find(
        (item) => item.identifier === touchDrag?.id,
      );
      if (!touchDrag || !touch) return;
      if (touchDrag.sheet === undefined) {
        const dx = Math.abs(touch.clientX - touchDrag.x);
        const up = touchDrag.y - touch.clientY;
        if (dx === 0 && up === 0) return;
        touchDrag.sheet =
          Math.abs(up) > dx &&
          (up > 0 ? !(open && size === 'full') : panel.scrollTop <= 0);
      }
      if (!touchDrag.sheet) return;
      event.preventDefault();
      followDrag(touchDrag, touch.clientY, () => undefined);
    },
    { passive: false },
  );
  const touchRelease = (event: TouchEvent) => {
    const ended = [...event.changedTouches].some(
      (item) => item.identifier === touchDrag?.id,
    );
    if (!touchDrag || !ended) return;
    const done = touchDrag;
    touchDrag = null;
    if (done.moved) settle(done);
  };
  panel.addEventListener('touchend', touchRelease);
  panel.addEventListener('touchcancel', touchRelease);
  // Arrow keys move the sheet between closed, half and full height.
  handle.addEventListener('keydown', (event) => {
    if (!compactLayout()) return;
    const steps = ['closed', 'half', 'full'] as const;
    const at = steps.indexOf(open ? size : 'closed');
    const next =
      event.key === 'ArrowUp'
        ? Math.min(2, at + 1)
        : event.key === 'ArrowDown'
          ? Math.max(0, at - 1)
          : -1;
    if (next < 0) return;
    event.preventDefault();
    open = next > 0;
    if (open) size = steps[next] as SheetSize;
    remember();
    layout();
  });
  layout();
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', layout);

  // The route's numbers, its trip options and its tabs come first, above the
  // points, which are the first tab (#206, #305). The elements move rather
  // than being reordered by CSS, so the focus order follows what is seen.
  const points = panel.querySelector('.points-section')!;
  points.before($('summary'), $('trip-card'), $('route-tabs'));
  // On wide screens Elevation opens in a strip under the map (#305), where
  // its profile has the map's width; on the sheet it is one of the tabs.
  const placeForLayout = () => {
    $(compactLayout() ? 'route-details' : 'elevation-strip').append(
      $('elevation'),
    );
  };
  // The route's name is the summary's title on wide screens, edited in
  // place; phones ask for it when saving (#301).
  const routeName = document.querySelector('.gpx-name')!;
  routeName.append(icon('edit'));
  $('summary-title').before(routeName);
  placeForLayout();
  matchMedia(COMPACT).addEventListener('change', placeForLayout);

  // A point field brings its menu into view (#204): on the sheet, focusing
  // it raises the sheet to full height and scrolls the field to the top of
  // the panel. Leaving the point fields puts the sheet back, unless the
  // traveler moved it meanwhile: at once when focus moves elsewhere, and a
  // moment later when it just goes (a tap on the menu that blurred the field
  // first, as on iOS), so that tap still lands where it was aimed.
  const fields = $('points');
  /** Scrolls the panel to put a field at its top. */
  const reveal = (field: HTMLElement) => {
    const top =
      field.getBoundingClientRect().top -
      panel.getBoundingClientRect().top +
      panel.scrollTop;
    panel.scrollTo({ top: top - 8 });
  };
  const inField = (element: Element | null) =>
    !!element && fields.contains(element) && element.matches('input');
  const lower = () => {
    clearTimeout(lowerTimer);
    if (raisedFrom === null || inField(document.activeElement)) return;
    if (open && size === 'full') {
      size = raisedFrom;
      layout();
    }
    raisedFrom = null;
  };
  fields.addEventListener('focusin', (event) => {
    const field = event.target as HTMLElement;
    if (!compactLayout() || !open || !inField(field)) return;
    clearTimeout(lowerTimer);
    if (raisedFrom === null && size !== 'full') {
      raisedFrom = size;
      size = 'full';
      // At once, not animated: the browser scrolls the field into view
      // from the layout it finds now (see .sheet-raising).
      document.body.classList.add('sheet-raising');
      layout();
      void panel.offsetHeight;
      requestAnimationFrame(() =>
        document.body.classList.remove('sheet-raising'),
      );
    }
    reveal(field);
  });
  // In the side panel of a phone held sideways, what is above a field can
  // change as it is edited (the summary leaves once the route is out of
  // date, at once for a pasted or filled-in address) and take the field
  // out of the short panel's view: once that is laid out, the field is
  // brought back into view, and left where it is while it still shows
  // whole. The upright sheet keeps the field in view on its own.
  fields.addEventListener('input', (event) => {
    const field = event.target as HTMLElement;
    if (!sideSheet() || !inField(field)) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== field) return;
      const box = field.getBoundingClientRect(),
        view = panel.getBoundingClientRect();
      if (box.top < view.top || box.bottom > view.bottom) reveal(field);
    });
  });
  fields.addEventListener('focusout', (event) => {
    if (raisedFrom === null) return;
    clearTimeout(lowerTimer);
    if (event.relatedTarget) {
      if (!inField(event.relatedTarget as Element)) lower();
    } else lowerTimer = window.setTimeout(lower, 300);
  });

  // Export opens its menu above the action bar (#301); on a phone held
  // upright it is a sheet from the bottom of the screen, as Layers and analyses
  // (#308), and on one held sideways a card over the route panel, so it
  // leaves the panel's stacking context while it shows.
  const exportMenu = $('export-menu');
  const exportHome = exportMenu.parentElement!;
  const showExports = popupMenu($('export'), exportMenu, {
    onOpen: () =>
      (exportOverPage() ? document.body : exportHome).append(exportMenu),
  });
  // A tap on the dimmed page around the sheet or card lands on the menu's
  // backdrop.
  exportMenu.addEventListener('click', (event) => {
    const box = exportMenu.getBoundingClientRect();
    if (
      event.target === exportMenu &&
      (event.clientY < box.top ||
        event.clientY > box.bottom ||
        event.clientX < box.left ||
        event.clientX > box.right)
    )
      showExports(false);
  });

  // The sheet's handle shows the status line, which phones show nowhere
  // else. Closed, below the route's name, it gives way to the distance and
  // time unless it says something: progress, an error or a caveat (Route
  // ready. says nothing new).
  const mirror = () => {
    const line = $('status');
    $('peek-status').textContent = line.textContent;
    $('peek-status').toggleAttribute(
      'data-empty-prompt',
      line.hasAttribute('data-empty-prompt'),
    );
    $('panel-toggle').classList.toggle(
      'error',
      line.classList.contains('error'),
    );
    $('panel-toggle').classList.toggle(
      'saying',
      !line.hasAttribute('data-quiet') && !!line.textContent?.trim(),
    );
  };
  new MutationObserver(mirror).observe($('status'), {
    childList: true,
    characterData: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'data-empty-prompt', 'data-quiet'],
  });
  mirror();
}

export type ExportFormat = 'gpx' | 'tcx' | 'fit';
const formatInputs = () =>
  document.querySelectorAll<HTMLInputElement>('input[name="export-format"]');

/** The route file format chosen in the Export menu. */
export function exportFormat(): ExportFormat {
  return ([...formatInputs()].find((input) => input.checked)?.value ??
    'gpx') as ExportFormat;
}

/**
 * Simulate and Navigate beside the route's title on phones, always with
 * their icons: both with their words while they fit, then Navigate's word
 * with Simulate's icon alone, then both icons, whichever first keeps the
 * title as readable as the icons alone leave it (as many of its letters in
 * view, in a band no taller). Chosen by the band's
 * own width, again whenever it, the title or the language changes; wide
 * screens, without Navigate, keep Simulate route's icon and words.
 */
export function fitRouteActions() {
  const band = document.querySelector<HTMLElement>('.summary-head')!,
    navigate = $('navigate');
  // Each fit is tried on a copy of the band (`measureApart`), so the band
  // itself changes only to the fit chosen.
  const measure = (copy: HTMLElement, fit: RouteActionsFit) => {
    copy.dataset.fit = fit;
    const overflows = [copy, ...copy.querySelectorAll('button')].some(
      (e) => e.scrollWidth > e.clientWidth + 0.5,
    );
    return {
      letters: lettersInView(copy.querySelector('#summary-title')!),
      height: copy.getBoundingClientRect().height,
      overflows,
    };
  };
  const choose = () => {
    if (!band.offsetParent || getComputedStyle(navigate).display === 'none') {
      delete band.dataset.fit;
      return;
    }
    band.dataset.fit = measureApart(band, (copy): RouteActionsFit => {
      const icons = measure(copy, 'icons');
      const fits = (fit: RouteActionsFit) => {
        const m = measure(copy, fit);
        return (
          !m.overflows && m.letters >= icons.letters && m.height <= icons.height
        );
      };
      return fits('words')
        ? 'words'
        : fits('navigate-word')
          ? 'navigate-word'
          : 'icons';
    });
  };
  let frame = 0;
  const later = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(choose);
  };
  // The band's width, read from the stats below it: the band holds the
  // route's name field, whose own observer changes the band's height.
  let width = -1;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === width) return;
    width = entry.contentRect.width;
    later();
  }).observe($('summary-content'));
  // The title's text, a new route or language (attributes are left out: the
  // fit itself sets one).
  new MutationObserver(later).observe(band, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  document.fonts?.ready.then(later).catch(() => undefined);
}
type RouteActionsFit = 'words' | 'navigate-word' | 'icons';
/**
 * How many of an element's letters are in view: those above the bottom of
 * its box, so the lines its three-line limit cuts away do not count.
 */
function lettersInView(element: HTMLElement): number {
  const bottom = element.getBoundingClientRect().bottom + 0.5,
    range = document.createRange(),
    walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let letters = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode())
    for (let i = 0; i < node.textContent!.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const box = range.getClientRects()[0];
      if (box && box.width > 0 && box.bottom <= bottom) letters++;
    }
  return letters;
}

/**
 * The Export menu's format choice: the last one used on this device
 * (`export-format`), with the note and the action of the chosen format.
 */
function setupExportFormat() {
  const stored = readPreference(PREFERENCE.exportFormat);
  for (const input of formatInputs()) {
    if (input.value === stored) input.checked = true;
    input.onchange = () => {
      writePreference(PREFERENCE.exportFormat, input.value);
      showFormat();
    };
  }
  const showFormat = () => {
    const format = exportFormat();
    $('export-menu')
      .querySelectorAll<HTMLElement>('[data-format]')
      .forEach((e) => (e.hidden = e.dataset.format !== format));
  };
  showFormat();
}
