import { prisma } from "../db";
import { reindexDocument } from "../knowledge/documents";

// Re-embeds every document in the database. Saving one in the admin panel already does this for
// that document, so this is for a fresh database or after changing the embedding model.
async function main() {
  const documents = await prisma.document.findMany({ orderBy: { id: "asc" } });
  if (documents.length === 0) {
    console.log("No documents in the database. Run `npx prisma db seed` first.");
    return;
  }

  let total = 0;
  for (const document of documents) {
    const count = await reindexDocument(document);
    total += count;
    console.log(`${document.id}: ${count} chunks`);
  }
  console.log(`Ingested ${total} chunks from ${documents.length} documents.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
