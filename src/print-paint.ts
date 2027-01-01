import { SVG_NS } from './dom';
import { lettersOf, shortened } from './letters';

/**
 * Paints a laid-out printed page (#25) onto a canvas, for the PDF: the
 * page is built as HTML (`src/print-ui.ts`) and laid out off screen, then
 * its boxes, borders, text, images and SVG drawings are painted at print
 * resolution. It covers what the printed pages use, nothing more: solid
 * and dashed borders, rounded cards, background colors, the notes lines,
 * text with an ellipsis where it is cut, images with `object-fit`, and
 * inline SVG with its computed styles.
 */

/** SVG presentation properties copied from the page's styles. */
const SVG_PROPERTIES = [
  'fill',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-linecap',
  'stroke-linejoin',
  'opacity',
  'font-family',
  'font-size',
  'font-weight',
  'text-anchor',
  'vector-effect',
];
/** Millimeters between notes lines and their thickness (`.print-lines`). */
const NOTES_STEP = 7.5;
const NOTES_LINE = 0.25;
const PX_PER_MM = 96 / 25.4;

const transparent = (color: string) =>
  !color || color === 'transparent' || /rgba\(.*,\s*0\)$/.test(color);

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const image = new Image();
  return new Promise((resolve) => {
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** An SVG element as an image, its computed styles written into it. */
async function svgImage(svg: SVGSVGElement, width: number, height: number) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const originals = [svg, ...svg.querySelectorAll('*')];
  const copies = [copy, ...copy.querySelectorAll('*')];
  originals.forEach((element, i) => {
    const style = getComputedStyle(element);
    for (const property of SVG_PROPERTIES)
      copies[i].setAttribute(property, style.getPropertyValue(property));
  });
  copy.setAttribute('xmlns', SVG_NS);
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  copy.removeAttribute('class');
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], {
      type: 'image/svg+xml',
    }),
  );
  const image = await loadImage(url);
  URL.revokeObjectURL(url);
  return image;
}

/** Draws `image` into a box as `object-fit` places it. */
function drawFitted(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  box: DOMRect,
  fit: string,
) {
  const sw = image.naturalWidth,
    sh = image.naturalHeight;
  if (fit !== 'cover' && fit !== 'contain') {
    ctx.drawImage(image, box.x, box.y, box.width, box.height);
    return;
  }
  const scale = (fit === 'cover' ? Math.max : Math.min)(
    box.width / sw,
    box.height / sh,
  );
  const w = sw * scale,
    h = sh * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();
  ctx.drawImage(
    image,
    box.x + (box.width - w) / 2,
    box.y + (box.height - h) / 2,
    w,
    h,
  );
  ctx.restore();
}

/** Applies an element's CSS transform (a mirrored icon) around its center. */
function withTransform(
  ctx: CanvasRenderingContext2D,
  style: CSSStyleDeclaration,
  box: DOMRect,
  draw: () => void,
) {
  const matrix = style.transform;
  if (!matrix || matrix === 'none') return draw();
  const m = new DOMMatrix(matrix);
  ctx.save();
  ctx.translate(box.x + box.width / 2, box.y + box.height / 2);
  ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  ctx.translate(-(box.x + box.width / 2), -(box.y + box.height / 2));
  draw();
  ctx.restore();
}

/** Paints `page`, laid out without transforms, at `pxPerMm` pixels per mm. */
export async function paintPage(
  page: HTMLElement,
  pxPerMm: number,
): Promise<HTMLCanvasElement> {
  const scale = pxPerMm / PX_PER_MM;
  const origin = page.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(origin.width * scale);
  canvas.height = Math.round(origin.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  const box = (e: Element | Range) => {
    const r = e.getBoundingClientRect();
    return new DOMRect(r.x - origin.x, r.y - origin.y, r.width, r.height);
  };

  function borders(
    element: HTMLElement,
    style: CSSStyleDeclaration,
    r: DOMRect,
  ) {
    const side = (name: string) => ({
      width: parseFloat(style.getPropertyValue(`border-${name}-width`)) || 0,
      style: style.getPropertyValue(`border-${name}-style`),
      color: style.getPropertyValue(`border-${name}-color`),
    });
    const [top, right, bottom, left] = ['top', 'right', 'bottom', 'left'].map(
      side,
    );
    const radius = parseFloat(style.borderTopLeftRadius) || 0;
    const visible = (s: ReturnType<typeof side>) =>
      s.width > 0 && s.style !== 'none' && !transparent(s.color);
    if (
      radius > 0 &&
      [top, right, bottom, left].every(visible) &&
      element.tagName !== 'TD'
    ) {
      ctx.strokeStyle = top.color;
      ctx.lineWidth = top.width;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.roundRect(
        r.x + top.width / 2,
        r.y + top.width / 2,
        r.width - top.width,
        r.height - top.width,
        radius,
      );
      ctx.stroke();
      return;
    }
    const line = (
      s: ReturnType<typeof side>,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
    ) => {
      if (!visible(s)) return;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.setLineDash(s.style === 'dashed' ? [s.width * 3, s.width * 3] : []);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    line(top, r.left, r.top + top.width / 2, r.right, r.top + top.width / 2);
    line(
      bottom,
      r.left,
      r.bottom - bottom.width / 2,
      r.right,
      r.bottom - bottom.width / 2,
    );
    line(
      left,
      r.left + left.width / 2,
      r.top,
      r.left + left.width / 2,
      r.bottom,
    );
    line(
      right,
      r.right - right.width / 2,
      r.top,
      r.right - right.width / 2,
      r.bottom,
    );
    ctx.setLineDash([]);
  }

  /**
   * Where the browser placed a word of `node`, from `start`: in pieces, one on
   * each line, if it breaks within it, as in a script without spaces.
   */
  function placed(node: Text, start: number, word: string) {
    const range = document.createRange();
    const place = (from: number, text: string) => {
      range.setStart(node, from);
      range.setEnd(node, from + text.length);
      return box(range);
    };
    const whole = place(start, word);
    if (range.getClientRects().length < 2) return [{ text: word, r: whole }];
    const pieces: { text: string; r: DOMRect }[] = [];
    let at = start;
    for (const letter of lettersOf(word)) {
      const r = place(at, letter);
      at += letter.length;
      const last = pieces.at(-1);
      if (last && Math.abs(r.top - last.r.top) < 1) {
        last.text += letter;
        last.r.width = r.right - last.r.left;
      } else pieces.push({ text: letter, r });
    }
    return pieces;
  }

  /** The text of a node word by word, as the browser placed it. */
  function paintText(
    node: Text,
    style: CSSStyleDeclaration,
    cut: number | null,
  ) {
    const value = node.nodeValue ?? '';
    if (!value.trim()) return;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = style.color;
    ctx.textBaseline = 'alphabetic';
    const ascent = ctx.measureText('Hg').fontBoundingBoxAscent;
    let at = 0;
    for (const word of value.split(/(\s+)/)) {
      const start = at;
      at += word.length;
      if (!word.trim()) continue;
      for (const { text, r } of placed(node, start, word)) {
        if (!r.width) continue;
        if (cut !== null && r.right > cut) {
          // Cut here: as much as fits, then the ellipsis.
          const room = cut - r.left;
          const shown = shortened(
            text,
            (shown) => ctx.measureText(shown).width <= room,
          );
          ctx.fillText(shown, r.left, r.top + ascent);
          return 'cut';
        }
        ctx.fillText(text, r.left, r.top + ascent);
      }
    }
    return null;
  }

  async function paint(element: Element, cut: number | null): Promise<void> {
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    const r = box(element);
    if (element instanceof SVGSVGElement) {
      const image = await svgImage(
        element,
        Math.ceil(r.width * scale),
        Math.ceil(r.height * scale),
      );
      if (image)
        withTransform(ctx, style, r, () =>
          ctx.drawImage(image, r.x, r.y, r.width, r.height),
        );
      return;
    }
    if (!(element instanceof HTMLElement)) return;
    if (!transparent(style.backgroundColor)) {
      ctx.fillStyle = style.backgroundColor;
      ctx.fillRect(r.x, r.y, r.width, r.height);
    }
    if (element.classList.contains('print-lines')) {
      ctx.fillStyle = '#b8c2cb';
      for (
        let y = r.top + (NOTES_STEP - NOTES_LINE) * PX_PER_MM;
        y < r.bottom;
        y += NOTES_STEP * PX_PER_MM
      )
        ctx.fillRect(r.left, y, r.width, NOTES_LINE * PX_PER_MM);
    }
    borders(element, style, r);
    if (element instanceof HTMLImageElement) {
      if (element.complete && element.naturalWidth)
        drawFitted(ctx, element, r, style.objectFit);
      return;
    }
    const clips = style.overflow === 'hidden' || style.overflowX === 'hidden';
    const ellipsis =
      style.textOverflow === 'ellipsis' &&
      element.scrollWidth > element.clientWidth + 1
        ? r.right - (parseFloat(style.paddingRight) || 0)
        : cut;
    if (clips) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x, r.y, r.width, r.height);
      ctx.clip();
    }
    for (const child of element.childNodes) {
      if (child instanceof Text) {
        if (paintText(child, style, ellipsis) === 'cut') break;
      } else if (child instanceof Element) await paint(child, ellipsis);
    }
    if (clips) ctx.restore();
  }

  // Images still loading (the map) are waited for first.
  for (const image of page.querySelectorAll('img'))
    if (!image.complete) await image.decode().catch(() => undefined);
  await paint(page, null);
  return canvas;
}

/** An inline SVG drawing (an icon) as an image `size` pixels square. */
export async function iconImage(svg: SVGSVGElement, size: number) {
  document.body.append(svg);
  const image = await svgImage(svg, size, size);
  svg.remove();
  return image;
}
