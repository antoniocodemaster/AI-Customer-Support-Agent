import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { hashToken } from "../auth/tokens";
import { prisma } from "../db";
import { createUser, resetDatabase, sessionCookie, tokenFrom } from "../test/db";

// Real routes, real database, requests sent in memory by supertest.
// The rate limiters are replaced with pass-throughs here, because these tests log in far more
// often than a person would. rateLimit.test.ts checks the real limiters on their own.
vi.mock("express-rate-limit", () => ({
  rateLimit: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));
vi.mock("../email/sendEmail", () => ({ sendEmail: vi.fn().mockResolvedValue(undefined) }));

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/auth/signup", () => {
  it("creates the account, logs it in with an httpOnly cookie and stores only a hash", async () => {
    const agent = request.agent(app);

    const res = await agent
      .post("/api/auth/signup")
      .send({ email: "New@Example.com", password: "long-enough" });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("new@example.com");

    const cookie = sessionCookie(res);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: "new@example.com" } });
    expect(user.passwordHash).not.toContain("long-enough");

    const me = await agent.get("/api/auth/me");
    expect(me.body.user).toEqual({ id: user.id, email: "new@example.com", role: "user" });
  });

  it("refuses a second account with the same email, whatever its case", async () => {
    await createUser("staff@example.com");

    const res = await request(app)
      .post("/api/auth/signup")
      .send({ email: "STAFF@example.com", password: "long-enough" });

    expect(res.status).toBe(409);
    expect(await prisma.user.count()).toBe(1);
  });

  it.each([
    [{ email: "not-an-email", password: "long-enough" }, "Please enter a valid email address."],
    [{ email: "a@example.com", password: "short" }, "Passwords need at least 8 characters."],
    [{ email: "a@example.com" }, undefined],
  ])("rejects invalid input %j with 400", async (body, message) => {
    const res = await request(app).post("/api/auth/signup").send(body);

    expect(res.status).toBe(400);
    if (message) expect(res.body.error).toBe(message);
    expect(await prisma.user.count()).toBe(0);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with the right password and stores the session token hashed", async () => {
    const user = await createUser();
    const agent = request.agent(app);

    const res = await agent
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: user.id, email: user.email, role: "user" });

    // The database holds the SHA-256 of the cookie's token, never the token itself.
    const token = tokenFrom(sessionCookie(res) ?? "");
    const session = await prisma.session.findUniqueOrThrow({ where: { id: hashToken(token) } });
    expect(session.userId).toBe(user.id);
    expect(await prisma.session.findUnique({ where: { id: token } })).toBeNull();

    expect((await agent.get("/api/auth/me")).body.user).toEqual({
      id: user.id,
      email: user.email,
      role: "user",
    });
  });

  it("matches the email whatever its case", async () => {
    const user = await createUser("staff@example.com");
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "Staff@Example.COM", password: user.password });
    expect(res.status).toBe(200);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    const user = await createUser();

    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "wrong-password" });
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "wrong-password" });

    // Identical status and body: the form doesn't reveal which emails have accounts.
    for (const res of [wrongPassword, unknownEmail]) {
      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: "Wrong email or password." });
      expect(sessionCookie(res)).toBeUndefined();
    }
    expect(await prisma.session.count()).toBe(0);
  });
});

describe("GET /api/auth/me", () => {
  it("answers 200 with user null for a visitor without a cookie", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });
  });

  it("ignores a token that was never issued", async () => {
    const res = await request(app).get("/api/auth/me").set("Cookie", "session=made-up-token");
    expect(res.body).toEqual({ user: null });
  });

  it("treats an expired session as logged out and deletes it", async () => {
    const user = await createUser();
    await prisma.session.create({
      data: { id: hashToken("old-token"), userId: user.id, expiresAt: new Date(Date.now() - 1000) },
    });

    const res = await request(app).get("/api/auth/me").set("Cookie", "session=old-token");

    expect(res.body).toEqual({ user: null });
    expect(await prisma.session.count()).toBe(0);
  });
});

describe("POST /api/auth/logout", () => {
  it("ends the session, so the old cookie stops working everywhere", async () => {
    const user = await createUser();
    const agent = request.agent(app);
    const login = await agent
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });
    const oldCookie = (sessionCookie(login) ?? "").split(";")[0];

    const res = await agent.post("/api/auth/logout");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    // The browser is told to drop the cookie...
    expect(sessionCookie(res)).toMatch(/^session=;/);
    // ...and even someone who kept a copy of it can't use it any more.
    expect(await prisma.session.count()).toBe(0);
    const me = await request(app).get("/api/auth/me").set("Cookie", oldCookie);
    expect(me.body).toEqual({ user: null });
  });

  it("logs out only this browser, not the user's other sessions", async () => {
    const user = await createUser();
    const laptop = request.agent(app);
    const phone = request.agent(app);
    for (const device of [laptop, phone]) {
      await device.post("/api/auth/login").send({ email: user.email, password: user.password });
    }

    await laptop.post("/api/auth/logout");

    expect((await laptop.get("/api/auth/me")).body.user).toBeNull();
    expect((await phone.get("/api/auth/me")).body.user).toEqual({
      id: user.id,
      email: user.email,
      role: "user",
    });
  });

  it("succeeds for a visitor who isn't logged in", async () => {
    const res = await request(app).post("/api/auth/logout");
    expect(res.status).toBe(200);
  });
});
