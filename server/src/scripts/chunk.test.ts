import { describe, expect, it } from "vitest";
import { chunk, MAX_CHUNK_CHARS } from "./chunk";

const paragraph = (length: number, letter = "a") => letter.repeat(length);

describe("chunk", () => {
  it("returns nothing for empty or whitespace-only text", () => {
    expect(chunk("")).toEqual([]);
    expect(chunk("  \n\n \n  ")).toEqual([]);
  });

  it("keeps short paragraphs together in one chunk, separated by a blank line", () => {
    expect(chunk("# Returns\n\nYou have 30 days.\n\nRefunds take 5 days.")).toEqual([
      "# Returns\n\nYou have 30 days.\n\nRefunds take 5 days.",
    ]);
  });

  it("treats a line with only spaces as a paragraph break and trims paragraphs", () => {
    expect(chunk("  first  \n   \n  second  ")).toEqual(["first\n\nsecond"]);
  });

  it("keeps single line breaks inside a paragraph", () => {
    expect(chunk("line one\nline two")).toEqual(["line one\nline two"]);
  });

  it("starts a new chunk before one would pass MAX_CHUNK_CHARS", () => {
    const a = paragraph(600, "a");
    const b = paragraph(600, "b");
    expect(chunk(`${a}\n\n${b}`)).toEqual([a, b]);
  });

  it("fills a chunk up to exactly MAX_CHUNK_CHARS, counting the blank line between paragraphs", () => {
    const a = paragraph(499, "a");
    const b = paragraph(MAX_CHUNK_CHARS - 499 - 2, "b");
    const [only, ...rest] = chunk(`${a}\n\n${b}`);
    expect(only).toHaveLength(MAX_CHUNK_CHARS);
    expect(rest).toEqual([]);
  });

  it("never splits a paragraph, even one longer than MAX_CHUNK_CHARS", () => {
    const long = paragraph(MAX_CHUNK_CHARS + 500);
    const chunks = chunk(`short\n\n${long}\n\nafter`);
    expect(chunks).toEqual(["short", long, "after"]);
  });

  it("loses no text: every paragraph appears in exactly one chunk, in order", () => {
    const paragraphs = Array.from({ length: 20 }, (_, i) => `Paragraph ${i}. ${paragraph(150)}`);
    const chunks = chunk(paragraphs.join("\n\n"));
    expect(chunks.join("\n\n")).toBe(paragraphs.join("\n\n"));
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(MAX_CHUNK_CHARS);
  });
});
