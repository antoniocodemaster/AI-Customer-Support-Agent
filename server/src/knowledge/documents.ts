import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { embed, toVectorLiteral } from "../llm/client";
import { chunk } from "../scripts/chunk";

// Document is the source of truth. DocumentChunk is a search index built from it: the same
// text cut into pieces, each with its vector. The two must always change together.

type EmbeddedChunk = { content: string; vector: number[] };

async function embedContent(content: string): Promise<EmbeddedChunk[]> {
  const chunks = chunk(content);
  const vectors = await embed(chunks);
  return chunks.map((text, i) => ({ content: text, vector: vectors[i] }));
}

async function replaceChunks(
  tx: Prisma.TransactionClient,
  documentId: string,
  chunks: EmbeddedChunk[],
) {
  await tx.documentChunk.deleteMany({ where: { documentId } });
  for (const { content, vector } of chunks) {
    await tx.$executeRaw`
      INSERT INTO "DocumentChunk" (id, "documentId", content, embedding, "createdAt")
      VALUES (gen_random_uuid()::text, ${documentId}, ${content}, ${toVectorLiteral(vector)}::vector, now())
    `;
  }
}

/**
 * Saves new text and its search index together, so the agent never searches an old version.
 * Embedding goes first, outside the transaction: it's a slow network call, and if it fails
 * nothing has been written yet, so the previous version stays in place.
 */
export async function saveDocument(id: string, content: string) {
  const chunks = await embedContent(content);
  return prisma.$transaction(async (tx) => {
    // Updating the document first locks its row, so two saves at once run one after the other.
    const document = await tx.document.update({ where: { id }, data: { content } });
    await replaceChunks(tx, id, chunks);
    return { ...document, chunkCount: chunks.length };
  });
}

/** Rebuilds a document's search index without changing its text. Returns the chunk count. */
export async function reindexDocument(document: { id: string; content: string }) {
  const chunks = await embedContent(document.content);
  await prisma.$transaction((tx) => replaceChunks(tx, document.id, chunks));
  return chunks.length;
}
