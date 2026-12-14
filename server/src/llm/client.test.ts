import { afterEach, describe, expect, it, vi } from "vitest";
import { config } from "../config";
import { embed, llm, toVectorLiteral } from "./client";

// Fakes the provider's embeddings endpoint, so no request reaches Ollama or OpenAI.
// The real method returns the SDK's APIPromise; the code under test only awaits it,
// so a plain resolved value is enough, hence the cast.
const fakeEmbeddings = (...vectors: number[][]) =>
  vi
    .spyOn(llm.embeddings, "create")
    .mockResolvedValue({ data: vectors.map((embedding) => ({ embedding })) } as never);

const vectorOf = (length: number) => Array.from({ length }, (_, i) => i / length);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("toVectorLiteral", () => {
  it("formats a vector the way pgvector reads it", () => {
    expect(toVectorLiteral([0.1, -0.2, 3])).toBe("[0.1,-0.2,3]");
  });
});

describe("embed", () => {
  it("asks for the model and dimensions from env and returns one vector per text", async () => {
    const size = config.embedding.dimensions;
    const create = fakeEmbeddings(vectorOf(size), vectorOf(size));

    const vectors = await embed(["first", "second"]);

    expect(create).toHaveBeenCalledWith({
      model: config.embedding.model,
      input: ["first", "second"],
      dimensions: size,
    });
    expect(vectors).toHaveLength(2);
    expect(vectors[0]).toHaveLength(size);
  });

  // A model that returns another size would otherwise be stored or searched with a
  // mismatched vector, and pgvector would reject it, or worse, compare the wrong things.
  it("throws a clear error when the model returns the wrong number of dimensions", async () => {
    fakeEmbeddings(vectorOf(384));
    await expect(embed(["text"])).rejects.toThrow(/384 dimensions but EMBEDDING_DIMENSIONS/);
  });
});
