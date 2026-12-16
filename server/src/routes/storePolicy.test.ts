import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { config } from "../config";
import { prisma } from "../db";
import { saveDocument } from "../knowledge/documents";
import { embed } from "../llm/client";
import { createUser, resetDatabase } from "../test/db";

// One set of values feeds the store page (the public GET) and the agent (the documents' chunks).
// These tests check that a change reaches both, or neither.
vi.mock("express-rate-limit", () => ({
  rateLimit: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));
vi.mock("../llm/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../llm/client")>()),
  embed: vi.fn(),
}));
const fakeEmbed = vi.mocked(embed);

// The schema's defaults, which are also what the starter documents were written for.
const defaults = {
  returnWindowDays: 30,
  returnShippingFee: "6.99",
  refundDays: "5–7",
  freeShippingMinimum: "50.00",
  standardShippingFee: "5.99",
  standardShippingDays: "3–5",
  expressShippingFee: "14.99",
  expressShippingDays: "1–2",
  warrantyYears: 1,
};
const changed = { ...defaults, returnWindowDays: 10 };

async function agentWithRole(role: "user" | "admin") {
  const user = await createUser(`${role}@example.com`, "correct-password", role);
  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email: user.email, password: user.password });
  return agent;
}

const publicValues = async () => (await request(app).get("/api/store-policy")).body;

async function chunkTexts() {
  const chunks = await prisma.documentChunk.findMany({
    select: { content: true },
    orderBy: { documentId: "asc" },
  });
  return chunks.map((c) => c.content);
}

beforeEach(async () => {
  vi.resetAllMocks();
  await resetDatabase();
  const vector = new Array<number>(config.embedding.dimensions).fill(0.1);
  fakeEmbed.mockImplementation(async (texts) => texts.map(() => vector));

  for (const [id, content] of [
    ["returns", "Return within {{returnWindowDays}} days."],
    ["shipping", "Express costs {{expressShippingFee}}."],
  ]) {
    await prisma.document.create({ data: { id, title: id, content } });
    await saveDocument(id, content);
  }
  fakeEmbed.mockClear();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/store-policy", () => {
  it("gives the values to anyone, for the store page", async () => {
    const res = await request(app).get("/api/store-policy");
    expect(res.status).toBe(200);
    expect(res.body).toEqual(defaults);
  });
});

describe("PATCH /api/admin/store-policy", () => {
  it("changes the store page's values and the agent's text together", async () => {
    const agent = await agentWithRole("admin");

    const res = await agent.patch("/api/admin/store-policy").send(changed);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(changed);
    expect(await publicValues()).toEqual(changed);
    expect(await chunkTexts()).toEqual(["Return within 10 days.", "Express costs $14.99."]);
    // Only the document that mentions the return window was embedded again.
    expect(fakeEmbed.mock.calls).toEqual([[["Return within 10 days."]]]);
  });

  it("changes neither when embedding fails", async () => {
    // The app logs the error it answers with: keep that out of the test output.
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const agent = await agentWithRole("admin");
    fakeEmbed.mockRejectedValue(new Error("Connection error."));

    const res = await agent.patch("/api/admin/store-policy").send(changed);

    expect(res.status).toBe(500);
    expect(await publicValues()).toEqual(defaults);
    expect(await chunkTexts()).toEqual(["Return within 30 days.", "Express costs $14.99."]);
    log.mockRestore();
  });

  it("stays consistent when a document and a value are saved at the same moment", async () => {
    const agent = await agentWithRole("admin");

    await Promise.all([
      agent
        .patch("/api/admin/documents/returns")
        .send({ content: "You have {{returnWindowDays}} days to return." }),
      agent.patch("/api/admin/store-policy").send(changed),
    ]);

    expect((await chunkTexts())[0]).toBe("You have 10 days to return.");
  });

  it("refuses visitors and non-admins", async () => {
    const visitor = await request(app).patch("/api/admin/store-policy").send(changed);
    expect(visitor.status).toBe(401);

    const user = await agentWithRole("user");
    expect((await user.patch("/api/admin/store-policy").send(changed)).status).toBe(403);

    expect(await publicValues()).toEqual(defaults);
  });

  it("refuses an invalid or missing value with a message, and changes nothing", async () => {
    const agent = await agentWithRole("admin");

    const invalid = await agent
      .patch("/api/admin/store-policy")
      .send({ ...defaults, returnWindowDays: 0 });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error).toBe("The return window must be a whole number from 2 to 365.");

    const missing = await agent.patch("/api/admin/store-policy").send({ returnWindowDays: 10 });
    expect(missing.status).toBe(400);
    expect(await publicValues()).toEqual(defaults);
  });
});
