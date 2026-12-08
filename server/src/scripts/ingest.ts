import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../db";
import { embed, toVectorLiteral } from "../llm/client";

const KNOWLEDGE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../knowledge");
const MAX_CHUNK_CHARS = 1000;

/** Split on blank lines, then pack paragraphs into chunks of up to MAX_CHUNK_CHARS. */
function chunk(text: string): string[] {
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

async function main() {
  const files = (await readdir(KNOWLEDGE_DIR)).filter((f) => f.endsWith(".md"));
  if (files.length === 0) {
    console.log(`No .md files in ${KNOWLEDGE_DIR}`);
    return;
  }

  await prisma.documentChunk.deleteMany();

  let total = 0;
  for (const file of files) {
    const text = await readFile(path.join(KNOWLEDGE_DIR, file), "utf8");
    const chunks = chunk(text);
    const vectors = await embed(chunks);
    for (let i = 0; i < chunks.length; i++) {
      await prisma.$executeRaw`
        INSERT INTO "DocumentChunk" (id, source, content, embedding, "createdAt")
        VALUES (gen_random_uuid()::text, ${file}, ${chunks[i]}, ${toVectorLiteral(vectors[i])}::vector, now())
      `;
    }
    total += chunks.length;
    console.log(`${file}: ${chunks.length} chunks`);
  }
  console.log(`Ingested ${total} chunks from ${files.length} files.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
