/**
 * A canvas as an image file, encoded at once; null when it cannot be, as a
 * canvas too large. Not with `toBlob`, whose file is the same: for a PNG or a
 * JPEG Chromium waits until it finds the page idle, even one with nothing
 * else to do, and only gives up after 1 s without starting, or another 5.7 s
 * without finishing (4 s and 9 s on Android) (#567).
 */
export function canvasBlob(
  canvas: HTMLCanvasElement,
  type: 'image/png' | 'image/jpeg',
  quality?: number,
): Blob | null {
  const url = canvas.toDataURL(type, quality);
  const start = `data:${type};base64,`;
  if (!url.startsWith(start)) return null;
  const text = atob(url.slice(start.length));
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return new Blob([bytes], { type });
}
