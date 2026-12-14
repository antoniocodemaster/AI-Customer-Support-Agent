import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { prisma } from "../db";
import { createUser, resetDatabase } from "../test/db";

// The admin panel is a public demo: anyone can read it, only logged-in staff can change it.
// The guard in routes/admin.ts decides by HTTP method, so these tests check both sides.
vi.mock("express-rate-limit", () => ({
  rateLimit: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

async function createTicket() {
  const conversation = await prisma.conversation.create({ data: {} });
  return prisma.ticket.create({ data: { conversationId: conversation.id, reason: "Refund" } });
}

async function loggedInAgent() {
  const user = await createUser();
  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email: user.email, password: user.password });
  return agent;
}

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("admin reads", () => {
  it.each([
    "/api/admin/stats",
    "/api/admin/conversations",
    "/api/admin/tickets",
    "/api/admin/orders",
  ])("GET %s works without logging in", async (path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(200);
  });
});

describe("admin changes", () => {
  it("refuses to update a ticket without a session, and leaves it unchanged", async () => {
    const ticket = await createTicket();

    const res = await request(app)
      .patch(`/api/admin/tickets/${ticket.id}`)
      .send({ status: "resolved" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Please log in to do that." });
    const after = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(after.status).toBe("open");
  });

  it("updates a ticket for a logged-in user", async () => {
    const ticket = await createTicket();
    const agent = await loggedInAgent();

    const res = await agent.patch(`/api/admin/tickets/${ticket.id}`).send({ status: "resolved" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("resolved");
  });

  // The guard runs before routing, so every non-read method is refused without a session,
  // even on paths that don't exist yet. A future POST or DELETE route is protected by default.
  it.each(["post", "put", "patch", "delete"] as const)(
    "refuses %s on any admin path without a session",
    async (method) => {
      const res = await request(app)[method]("/api/admin/some-future-route");
      expect(res.status).toBe(401);
    },
  );

  it("answers 401, not 500, for a malformed session cookie", async () => {
    const ticket = await createTicket();
    const res = await request(app)
      .patch(`/api/admin/tickets/${ticket.id}`)
      .set("Cookie", "session=%E0")
      .send({ status: "resolved" });
    expect(res.status).toBe(401);
  });

  it("refuses a logged-out session", async () => {
    const ticket = await createTicket();
    const agent = await loggedInAgent();
    await agent.post("/api/auth/logout");

    const res = await agent.patch(`/api/admin/tickets/${ticket.id}`).send({ status: "resolved" });

    expect(res.status).toBe(401);
  });
});
