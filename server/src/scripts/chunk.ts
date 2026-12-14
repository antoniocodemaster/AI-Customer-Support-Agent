export const MAX_CHUNK_CHARS = 1000;

/**
 * Split on blank lines, then pack paragraphs into chunks of up to MAX_CHUNK_CHARS.
 * A single paragraph longer than the limit is kept whole, as one oversized chunk.
 */
export function chunk(text: string): string[] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const p of paragraphs) {
    if (current && current.length + p.length + 2 > MAX_CHUNK_CHARS) {
      chunks.push(current);
      current = "";
    }
    current = current ? `${current}\n\n${p}` : p;
  }
  if (current) chunks.push(current);
  return chunks;
}
