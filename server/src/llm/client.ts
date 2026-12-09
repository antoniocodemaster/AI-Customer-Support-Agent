import OpenAI from "openai";
import { config } from "../config";

// Any OpenAI-compatible endpoint works here. By default this is local Ollama,
// so no paid API is called. Swap provider by changing LLM_BASE_URL / LLM_MODEL.
export const llm = new OpenAI({
  baseURL: config.llm.baseURL,
  apiKey: config.llm.apiKey,
});

export async function embed(texts: string[]): Promise<number[][]> {
  // `dimensions` makes OpenAI's text-embedding-3 models return 768 numbers to fit vector(768).
  // Ollama accepts it too; nomic-embed-text is 768 already.
  const res = await llm.embeddings.create({
    model: config.embedding.model,
    input: texts,
    dimensions: config.embedding.dimensions,
  });
  const vectors = res.data.map((d) => d.embedding);
  for (const v of vectors) {
    if (v.length !== config.embedding.dimensions) {
      throw new Error(
        `Embedding has ${v.length} dimensions but EMBEDDING_DIMENSIONS is ${config.embedding.dimensions}. ` +
          `Update the env var and the vector(...) size in prisma/schema.prisma to match.`,
      );
    }
  }
  return vectors;
}

/** pgvector text format: "[0.1,0.2,...]" */
export function toVectorLiteral(vector: number[]): string {
  return `[${vector.join(",")}]`;
}
