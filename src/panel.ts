import { byId as $, measureApart } from './dom';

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
const sideSheet = (): boolean => matchMedia(SIDE_SHEET).matches;
/** The open sheet covers the map: showing a place there closes it first. */
export const sheetCoversMap = (): boolean => compactLayout() && !sideSheet();
/** A phone held sideways under 375 px tall (#252). */
export const lowLandscape = (): boolean =>
  matchMedia('(orientation: landscape) and (max-height: 374px)').matches;
export const UPRIGHT = '(max-width: 759px) and (min-height: 501px)';
/**
 * A phone held upright, where menus over the route panel (Layers and analyses, #308,
 * and Export) open as sheets from the bottom of the screen.
 */
export const uprightPhone = (): boolean => matchMedia(UPRIGHT).matches;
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

export type ExportFormat = 'gpx' | 'tcx' | 'fit';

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
 * Whether Plan has no point set, when its sheet is only as tall as the ways to
 * start. The other height is taken at once, not animated: a route framed in
 * the same moment is then placed clear of it.
 */
export function setPlanEmpty(empty: boolean): void {
  const { classList } = document.body;
  if (classList.contains('plan-empty') === empty) return;
  classList.add('sheet-at-once');
  classList.toggle('plan-empty', empty);
  // Measured, the height is there before the transition is back.
  $('sheet').getBoundingClientRect();
  classList.remove('sheet-at-once');
}
