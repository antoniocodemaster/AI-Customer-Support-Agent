import { prisma } from "../db";
import { embed, toVectorLiteral } from "../llm/client";

type ChunkRow = { source: string; content: string; score: number };

export async function searchKnowledgeBase(query: string, limit = 4) {
  const [vector] = await embed([query]);
  const literal = toVectorLiteral(vector);

  const rows = await prisma.$queryRaw<ChunkRow[]>`
    SELECT d.title AS source, c.content, 1 - (c.embedding <=> ${literal}::vector) AS score
    FROM "DocumentChunk" c
    JOIN "Document" d ON d.id = c."documentId"
    WHERE c.embedding IS NOT NULL
    ORDER BY c.embedding <=> ${literal}::vector
    LIMIT ${limit}
  `;

  if (rows.length === 0) {
    return { results: [], note: "The knowledge base is empty. Run `npm run ingest`." };
  }
  return {
    results: rows.map((r) => ({
      source: r.source,
      score: Number(r.score).toFixed(3),
      content: r.content,
    })),
  };
}
