import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { prisma } from "../db";
import { resetDatabase } from "../test/db";

// The other route tests switch the rate limiters off. This file keeps the real ones, to check
// that they actually stop password guessing and email flooding. The limiters count in memory,
// and Vitest gives every test file fresh modules, so the counts start at zero here.
vi.mock("../email/sendEmail", () => ({ sendEmail: vi.fn().mockResolvedValue(undefined) }));

beforeAll(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("auth rate limits", () => {
  it("blocks the 11th login attempt within 15 minutes", async () => {
    const attempt = () =>
      request(app).post("/api/auth/login").send({ email: "a@example.com", password: "guess-123" });

    for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401);

    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/Too many attempts/);
  });

  it("blocks the 6th password reset email within an hour", async () => {
    const ask = () =>
      request(app).post("/api/auth/forgot-password").send({ email: "a@example.com" });

    for (let i = 0; i < 5; i++) expect((await ask()).status).toBe(200);

    expect((await ask()).status).toBe(429);
  });
});
