import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { config } from "../config";
import { prisma } from "../db";
import { saveDocument } from "../knowledge/documents";
import { embed } from "../llm/client";
import { createUser, resetDatabase } from "../test/db";
import { searchKnowledgeBase } from "../tools/searchKnowledgeBase";

// The knowledge base is public to read and only admins can change it. Real routes and real
// database; only the embedding model is faked.
vi.mock("express-rate-limit", () => ({
  rateLimit: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));
vi.mock("../llm/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../llm/client")>()),
  embed: vi.fn(),
}));
const fakeEmbed = vi.mocked(embed);

const OLD_TEXT = "Return items within 30 days.";
const NEW_TEXT = "Return items within 10 days.";
const url = "/api/admin/documents/returns";

async function agentWithRole(role: "user" | "admin") {
  const user = await createUser(`${role}@example.com`, "correct-password", role);
  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email: user.email, password: user.password });
  return agent;
}

/** What is stored now: the document's text and the text of its chunks. */
async function stored() {
  const document = await prisma.document.findUniqueOrThrow({
    where: { id: "returns" },
    include: { chunks: { select: { content: true } } },
  });
  return { content: document.content, chunks: document.chunks.map((c) => c.content) };
}

beforeEach(async () => {
  vi.resetAllMocks();
  await resetDatabase();
  // Every text gets the same vector: these tests are about what is stored, not the ranking.
  const vector = new Array<number>(config.embedding.dimensions).fill(0.1);
  fakeEmbed.mockImplementation(async (texts) => texts.map(() => vector));

  await prisma.document.create({
    data: { id: "returns", title: "Returns and refunds", content: OLD_TEXT },
  });
  await saveDocument("returns", OLD_TEXT);
  fakeEmbed.mockClear();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/admin/documents", () => {
  it("shows the documents to anyone, without logging in", async () => {
    const res = await request(app).get("/api/admin/documents");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        id: "returns",
        title: "Returns and refunds",
        content: OLD_TEXT,
        renderedContent: OLD_TEXT,
        updatedAt: expect.any(String),
        chunkCount: 1,
      },
    ]);
  });
});

describe("PATCH /api/admin/documents/:id", () => {
  it("refuses a visitor who isn't logged in", async () => {
    const res = await request(app).patch(url).send({ content: NEW_TEXT });

    expect(res.status).toBe(401);
    expect(await stored()).toEqual({ content: OLD_TEXT, chunks: [OLD_TEXT] });
  });

  it("refuses a logged-in user who isn't an admin, before any embedding call", async () => {
    const agent = await agentWithRole("user");

    const res = await agent.patch(url).send({ content: NEW_TEXT });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "Only admin accounts can do that." });
    expect(await stored()).toEqual({ content: OLD_TEXT, chunks: [OLD_TEXT] });
    expect(fakeEmbed).not.toHaveBeenCalled();
  });

  it("lets an admin change the text, and the agent's search returns only the new version", async () => {
    const agent = await agentWithRole("admin");

    const res = await agent.patch(url).send({ content: NEW_TEXT });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: "returns", content: NEW_TEXT, chunkCount: 1 });
    expect(await stored()).toEqual({ content: NEW_TEXT, chunks: [NEW_TEXT] });
    const { results } = await searchKnowledgeBase("How long do I have to return something?");
    expect(results.map((r) => r.content)).toEqual([NEW_TEXT]);
  });

  it("applies a role change to a session that is already open", async () => {
    const agent = await agentWithRole("admin");
    await prisma.user.updateMany({ data: { role: "user" } });

    const res = await agent.patch(url).send({ content: NEW_TEXT });

    expect(res.status).toBe(403);
  });

  it("keeps the old text and its chunks when embedding fails", async () => {
    // The app logs the error it answers with: keep that out of the test output.
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const agent = await agentWithRole("admin");
    fakeEmbed.mockRejectedValue(new Error("Connection error."));

    const res = await agent.patch(url).send({ content: NEW_TEXT });

    expect(res.status).toBe(500);
    expect(await stored()).toEqual({ content: OLD_TEXT, chunks: [OLD_TEXT] });
    log.mockRestore();
  });

  it.each([
    ["blank", { content: "   " }, "A document can't be empty."],
    ["too long", { content: "a".repeat(10_001) }, "A document can have up to 10000 characters."],
    ["missing", {}, undefined],
  ])("rejects %s content with 400", async (_case, body, message) => {
    const agent = await agentWithRole("admin");

    const res = await agent.patch(url).send(body);

    expect(res.status).toBe(400);
    if (message) expect(res.body.error).toBe(message);
    expect(await stored()).toEqual({ content: OLD_TEXT, chunks: [OLD_TEXT] });
  });

  it("fills in placeholders for the agent, and refuses ones that don't exist", async () => {
    const agent = await agentWithRole("admin");
    const template = "Return items within {{returnWindowDays}} days.";

    const saved = await agent.patch(url).send({ content: template });
    expect(saved.body).toMatchObject({ content: template, renderedContent: OLD_TEXT });
    expect(await stored()).toEqual({ content: template, chunks: [OLD_TEXT] });

    const typo = await agent.patch(url).send({ content: "Within {{returnDays}} days." });
    expect(typo.status).toBe(400);
    expect(typo.body.error).toBe("Unknown placeholder: {{returnDays}}");
    expect(await stored()).toEqual({ content: template, chunks: [OLD_TEXT] });
  });

  it("answers 404 for an unknown document, without an embedding call", async () => {
    const agent = await agentWithRole("admin");

    const res = await agent.patch("/api/admin/documents/nope").send({ content: NEW_TEXT });

    expect(res.status).toBe(404);
    expect(fakeEmbed).not.toHaveBeenCalled();
  });
});

describe("becoming an admin", () => {
  it("can't be done by asking for the role at sign-up", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ email: "sneaky@example.com", password: "long-enough", role: "admin" });

    expect(res.body.user.role).toBe("user");
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "sneaky@example.com" } });
    expect(user.role).toBe("user");
  });
});
