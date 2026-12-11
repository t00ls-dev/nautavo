// A request body read with a ceiling, shared by the Worker's routes that take
// one (src/sync-server.ts, src/routing-proxy.ts).
// Runtime imports keep their extension: the Worker loads this file.

/**
 * The request's body as text, or null once it passes `limit` bytes: a
 * declared length over it is refused before reading, and the rest is read
 * only up to it, so an oversized body never fills the Worker's memory.
 */
export async function cappedText(
  request: Request,
  limit: number,
): Promise<string | null> {
  if (Number(request.headers.get('Content-Length') ?? 0) > limit) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}
