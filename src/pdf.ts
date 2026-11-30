/**
 * A minimal PDF of whole-page images (#25): each page one JPEG, drawn edge
 * to edge on a page of the given size. Pure, so its structure can be
 * tested; the printed route draws the images (`src/print-paint.ts`). Exact
 * page sizes are what browsers' print engines would not guarantee.
 */

/** PDF points per millimeter. */
const PT_PER_MM = 72 / 25.4;

export interface PdfImage {
  /** JPEG bytes. */
  jpeg: Uint8Array;
  /** Pixels. */
  width: number;
  height: number;
}

/** The PDF bytes of `pages`, each on a page `widthMm` × `heightMm`. */
export function imagePdf(
  pages: PdfImage[],
  widthMm: number,
  heightMm: number,
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const add = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: string | (string | Uint8Array)[]) => {
    offsets[id] = length;
    add(`${id} 0 obj\n`);
    for (const piece of typeof body === 'string' ? [body] : body) add(piece);
    add('\nendobj\n');
  };
  const w = (widthMm * PT_PER_MM).toFixed(2),
    h = (heightMm * PT_PER_MM).toFixed(2);
  // Objects: 1 catalog, 2 page tree, then per page its page, image and
  // drawing.
  const pageId = (i: number) => 3 + i * 3;
  add('%PDF-1.4\n%âãÏÓ\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(
    2,
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${pageId(i)} 0 R`).join(' ')}] /Count ${pages.length} >>`,
  );
  pages.forEach((page, i) => {
    const id = pageId(i);
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`,
    );
    object(id + 1, [
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
      page.jpeg,
      '\nendstream',
    ]);
    const draw = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    object(id + 2, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  });
  const count = 3 + pages.length * 3;
  const xref = length;
  add(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++)
    add(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
