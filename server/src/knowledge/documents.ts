import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { embed, toVectorLiteral } from "../llm/client";
import { chunk } from "../scripts/chunk";
import { fillPlaceholders, getPolicyValues, type PolicyValues } from "./storePolicy";

// Document and StorePolicy are the source of truth. DocumentChunk is a search index built from
// them: the documents' text, with its placeholders filled in, cut into pieces, each with its
// vector. The index must always change together with what it is built from.

type EmbeddedChunk = { content: string; vector: number[] };

/** `text` is the final text, with no placeholders left: it's what the agent will read. */
async function embedText(text: string): Promise<EmbeddedChunk[]> {
  const chunks = chunk(text);
  const vectors = await embed(chunks);
  return chunks.map((content, i) => ({ content, vector: vectors[i] }));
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

// A save reads the documents and values, embeds (slow), then writes. If a document and a policy
// value were saved at the same moment, each could index the other's old version, so saves run one
// after the other. An in-memory queue is enough because the app runs as a single server process.
let lastSave: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(save: () => Promise<T>): Promise<T> {
  const result = lastSave.then(save);
  lastSave = result.catch(() => undefined);
  return result;
}

/**
 * Saves new text and its search index together, so the agent never searches an old version.
 * Embedding goes first, outside the transaction: it's a slow network call, and if it fails
 * nothing has been written yet, so the previous version stays in place.
 */
export function saveDocument(id: string, content: string) {
  return oneAtATime(async () => {
    const renderedContent = fillPlaceholders(content, await getPolicyValues());
    const chunks = await embedText(renderedContent);
    return prisma.$transaction(async (tx) => {
      const document = await tx.document.update({ where: { id }, data: { content } });
      await replaceChunks(tx, id, chunks);
      return { ...document, renderedContent, chunkCount: chunks.length };
    });
  });
}

/**
 * Saves the policy values and re-embeds every document whose text they change. All of it happens
 * in one transaction, so the store page and the agent switch to the new values together.
 */
export function savePolicyValues(values: PolicyValues) {
  return oneAtATime(async () => {
    const current = await getPolicyValues();
    const reindexed: { id: string; chunks: EmbeddedChunk[] }[] = [];
    for (const { id, content } of await prisma.document.findMany()) {
      const text = fillPlaceholders(content, values);
      if (text === fillPlaceholders(content, current)) continue;
      reindexed.push({ id, chunks: await embedText(text) });
    }
    await prisma.$transaction(async (tx) => {
      await tx.storePolicy.update({ where: { id: 1 }, data: values });
      for (const { id, chunks } of reindexed) await replaceChunks(tx, id, chunks);
    });
    return values;
  });
}

/** Rebuilds a document's search index without changing its text. Returns the chunk count. */
export async function reindexDocument(document: { id: string; content: string }) {
  const chunks = await embedText(fillPlaceholders(document.content, await getPolicyValues()));
  await prisma.$transaction((tx) => replaceChunks(tx, document.id, chunks));
  return chunks.length;
}
