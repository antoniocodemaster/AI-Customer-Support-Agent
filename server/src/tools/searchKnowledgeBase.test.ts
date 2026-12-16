import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "../config";
import { prisma } from "../db";
import { embed, toVectorLiteral } from "../llm/client";
import { resetDatabase } from "../test/db";
import { searchKnowledgeBase } from "./searchKnowledgeBase";

// Tests the retrieval SQL against real Postgres + pgvector, without an embedding model.
// embed() is replaced so the test picks the query's vector, and chunks are stored with
// hand-made vectors. The right answer is then known in advance: the chunk whose vector
// points the same way as the query's must come first.
vi.mock("../llm/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../llm/client")>()),
  embed: vi.fn(),
}));
const fakeEmbed = vi.mocked(embed);

const DIMS = config.embedding.dimensions;

/** A vector of DIMS numbers built from a few non-zero entries, e.g. { 0: 0.9, 1: 0.4 }. */
function vector(entries: Record<number, number>): number[] {
  const v = new Array<number>(DIMS).fill(0);
  for (const [i, value] of Object.entries(entries)) v[Number(i)] = value;
  return v;
}

/** Points straight along one axis: one "topic". Different axes have nothing in common. */
const axis = (i: number) => vector({ [i]: 1 });

/** Stores a one-chunk document. Its title is what the search returns as the source. */
async function insertChunk(title: string, content: string, embedding: number[] | null) {
  const { id } = await prisma.document.create({ data: { id: title, title, content } });
  const literal = embedding ? toVectorLiteral(embedding) : null;
  await prisma.$executeRaw`
    INSERT INTO "DocumentChunk" (id, "documentId", content, embedding, "createdAt")
    VALUES (gen_random_uuid()::text, ${id}, ${content}, ${literal}::vector, now())
  `;
}

const queryVector = (v: number[]) => fakeEmbed.mockResolvedValue([v]);

beforeEach(async () => {
  vi.clearAllMocks();
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("searchKnowledgeBase", () => {
  it("embeds the customer's question once", async () => {
    queryVector(axis(0));
    await searchKnowledgeBase("How do returns work?");
    expect(fakeEmbed).toHaveBeenCalledWith(["How do returns work?"]);
  });

  it("says the knowledge base is empty when nothing has been ingested", async () => {
    queryVector(axis(0));
    expect(await searchKnowledgeBase("anything")).toEqual({
      results: [],
      note: "The knowledge base is empty. Run `npm run ingest`.",
    });
  });

  it("returns the chunk that matches the question first, with a score of 1 for an exact match", async () => {
    await insertChunk("Returns", "You have 30 days to return an item.", axis(0));
    await insertChunk("Shipping", "Orders ship within 2 business days.", axis(1));
    await insertChunk("Warranty", "Every gadget has a 1-year warranty.", axis(2));
    queryVector(axis(1));

    const { results } = await searchKnowledgeBase("When will my order ship?");

    expect(results[0]).toEqual({
      source: "Shipping",
      score: "1.000",
      content: "Orders ship within 2 business days.",
    });
  });

  it("orders results from most to least similar", async () => {
    await insertChunk("Warranty", "warranty", axis(2));
    await insertChunk("Shipping", "shipping", axis(1));
    await insertChunk("Returns", "returns", axis(0));
    // Mostly about returns, a little about shipping, nothing about warranty.
    queryVector(vector({ 0: 0.9, 1: 0.4 }));

    const { results } = await searchKnowledgeBase("return a late delivery");

    expect(results.map((r) => r.source)).toEqual(["Returns", "Shipping", "Warranty"]);
    const scores = results.map((r) => Number(r.score));
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(scores[2]).toBe(0); // no overlap at all: cosine similarity 0
  });

  it("returns 4 chunks by default, or as many as asked", async () => {
    for (let i = 0; i < 6; i++) await insertChunk(`Doc ${i}`, `chunk ${i}`, axis(i));
    queryVector(vector({ 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }));

    expect((await searchKnowledgeBase("q")).results).toHaveLength(4);
    expect((await searchKnowledgeBase("q", 2)).results).toHaveLength(2);
  });

  it("skips chunks that were stored without an embedding", async () => {
    await insertChunk("Half-ingested", "no vector yet", null);
    await insertChunk("Returns", "returns", axis(0));
    queryVector(axis(0));

    const { results } = await searchKnowledgeBase("returns");

    expect(results.map((r) => r.source)).toEqual(["Returns"]);
  });
});
