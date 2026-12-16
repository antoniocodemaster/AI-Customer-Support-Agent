import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { hashToken } from "../auth/tokens";
import { prisma } from "../db";
import { sendEmail } from "../email/sendEmail";
import { createUser, resetDatabase, sessionCookie } from "../test/db";

// Same setup as auth.test.ts: no rate limits, and emails are captured instead of sent,
// so the test can read the reset link out of the email the way the user would.
vi.mock("express-rate-limit", () => ({
  rateLimit: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));
vi.mock("../email/sendEmail", () => ({ sendEmail: vi.fn().mockResolvedValue(undefined) }));
const sentEmails = vi.mocked(sendEmail);

/** Asks for a reset link and returns the token from the email that was "sent". */
async function requestResetToken(email: string): Promise<string> {
  await request(app).post("/api/auth/forgot-password").send({ email });
  const text = sentEmails.mock.calls.at(-1)?.[0].text ?? "";
  const token = /reset-password\?token=([0-9a-f]{64})/.exec(text)?.[1];
  if (!token) throw new Error(`No reset link in the email: ${text}`);
  return token;
}

const resetPassword = (token: string, password: string) =>
  request(app).post("/api/auth/reset-password").send({ token, password });

const login = (email: string, password: string) =>
  request(app).post("/api/auth/login").send({ email, password });

beforeEach(async () => {
  vi.clearAllMocks();
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/auth/forgot-password", () => {
  it("emails a one-time link to the account and stores only the token's hash", async () => {
    const user = await createUser();

    const token = await requestResetToken(user.email);

    expect(sentEmails).toHaveBeenCalledTimes(1);
    expect(sentEmails.mock.calls[0][0].to).toBe(user.email);
    expect(sentEmails.mock.calls[0][0].text).toContain(
      `http://localhost:5173/admin/reset-password?token=${token}`,
    );

    const stored = await prisma.passwordResetToken.findUniqueOrThrow({
      where: { id: hashToken(token) },
    });
    expect(stored.userId).toBe(user.id);
    expect(stored.usedAt).toBeNull();
    // Valid for 30 minutes (with a minute of slack for a slow test run).
    const minutesLeft = (stored.expiresAt.getTime() - Date.now()) / 60_000;
    expect(minutesLeft).toBeGreaterThan(29);
    expect(minutesLeft).toBeLessThanOrEqual(30);
  });

  it("answers the same for an unknown email, and sends nothing", async () => {
    await createUser("staff@example.com");

    const known = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "staff@example.com" });
    const unknown = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "nobody@example.com" });

    // Same status and body, so the form can't be used to find out who has an account.
    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(unknown.body).toEqual(known.body);
    expect(sentEmails).toHaveBeenCalledTimes(1);
  });

  it("rejects an invalid email with 400", async () => {
    const res = await request(app).post("/api/auth/forgot-password").send({ email: "nope" });
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/reset-password", () => {
  it("sets the new password and logs this browser in", async () => {
    const user = await createUser("staff@example.com", "old-password");
    const token = await requestResetToken(user.email);

    const res = await resetPassword(token, "new-password");

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: user.id, email: user.email, role: "user" });
    expect(sessionCookie(res)).toMatch(/HttpOnly/i);

    expect((await login(user.email, "new-password")).status).toBe(200);
    expect((await login(user.email, "old-password")).status).toBe(401);
  });

  it("logs out every session that existed before the reset", async () => {
    const user = await createUser("staff@example.com", "old-password");
    // Someone who knew the old password is logged in somewhere.
    const intruder = request.agent(app);
    await intruder.post("/api/auth/login").send({ email: user.email, password: "old-password" });
    expect((await intruder.get("/api/auth/me")).body.user).not.toBeNull();

    await resetPassword(await requestResetToken(user.email), "new-password");

    expect((await intruder.get("/api/auth/me")).body.user).toBeNull();
    // Only the session the reset itself just started is left.
    expect(await prisma.session.count()).toBe(1);
  });

  it("works only once", async () => {
    const user = await createUser();
    const token = await requestResetToken(user.email);

    expect((await resetPassword(token, "first-new-password")).status).toBe(200);
    const again = await resetPassword(token, "second-new-password");

    expect(again.status).toBe(400);
    expect(again.body.error).toBe(
      "This reset link is invalid or has expired. Please ask for a new one.",
    );
    expect((await login(user.email, "first-new-password")).status).toBe(200);
  });

  it("lets only one of two simultaneous requests with the same link win", async () => {
    const user = await createUser();
    const token = await requestResetToken(user.email);

    const results = await Promise.all([
      resetPassword(token, "password-one"),
      resetPassword(token, "password-two"),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
  });

  it("refuses an expired link", async () => {
    const user = await createUser("staff@example.com", "old-password");
    const token = await requestResetToken(user.email);
    await prisma.passwordResetToken.update({
      where: { id: hashToken(token) },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    expect((await resetPassword(token, "new-password")).status).toBe(400);
    expect((await login(user.email, "old-password")).status).toBe(200);
  });

  it("refuses a token that was never issued", async () => {
    await createUser();
    const res = await resetPassword("f".repeat(64), "new-password");
    expect(res.status).toBe(400);
  });

  it("cancels the earlier link when a new one is requested", async () => {
    const user = await createUser();
    const first = await requestResetToken(user.email);
    const second = await requestResetToken(user.email);

    expect((await resetPassword(first, "new-password")).status).toBe(400);
    expect((await resetPassword(second, "new-password")).status).toBe(200);
  });

  it("doesn't use up the link when the new password is too short", async () => {
    const user = await createUser();
    const token = await requestResetToken(user.email);

    const tooShort = await resetPassword(token, "short");
    expect(tooShort.status).toBe(400);
    expect(tooShort.body.error).toBe("Passwords need at least 8 characters.");

    expect((await resetPassword(token, "long-enough")).status).toBe(200);
  });
});
