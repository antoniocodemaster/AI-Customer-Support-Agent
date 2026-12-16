import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { config } from "../config";
import { prisma } from "../db";
import { sendEmail } from "../email/sendEmail";
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from "../auth/password";
import { endSession, getSessionUser, startSession } from "../auth/sessions";
import { createToken, hashToken } from "../auth/tokens";

// Session-based auth: login stores a session row and sets an httpOnly cookie with its token.
// Express 5 forwards rejected promises to the error handler, so no try/catch here.
export const authRouter = Router();

const RESET_LINK_MINUTES = 30;

const email = z
  .email("Please enter a valid email address.")
  .max(200)
  .transform((e) => e.toLowerCase());
const password = z
  .string()
  .min(8, "Passwords need at least 8 characters.")
  .max(200, "That password is too long.");
const credentials = z.object({ email, password });

// Slows down password guessing and mass sign-ups. Counted in memory per visitor IP.
const limiter = (limit: number, minutes: number) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many attempts. Please wait a few minutes and try again." },
  });
const loginLimiter = limiter(10, 15);
const emailLimiter = limiter(5, 60);

const firstError = (error: z.ZodError) => error.issues[0]?.message ?? "Invalid request";

authRouter.get("/me", async (req, res) => {
  // 200 with null rather than 401: not being logged in is the normal state for visitors.
  res.json({ user: await getSessionUser(req) });
});

authRouter.post("/signup", emailLimiter, async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: firstError(parsed.error) });
    return;
  }
  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    res.status(409).json({ error: "An account with that email already exists. Log in instead." });
    return;
  }
  const user = await prisma.user.create({
    data: { email: parsed.data.email, passwordHash: await hashPassword(parsed.data.password) },
  });
  await startSession(res, user.id);
  res.status(201).json({ user: { id: user.id, email: user.email, role: user.role } });
});

authRouter.post("/login", loginLimiter, async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: firstError(parsed.error) });
    return;
  }
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  // Always run one hash check, so an unknown email answers as slowly as a wrong password.
  const valid = await verifyPassword(
    parsed.data.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );
  if (!user || !valid) {
    // Same message for both cases: the form doesn't reveal which emails have accounts.
    res.status(401).json({ error: "Wrong email or password." });
    return;
  }
  await startSession(res, user.id);
  res.json({ user: { id: user.id, email: user.email, role: user.role } });
});

authRouter.post("/logout", async (req, res) => {
  await endSession(req, res);
  res.json({ ok: true });
});

authRouter.post("/forgot-password", emailLimiter, async (req, res) => {
  const parsed = z.object({ email }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: firstError(parsed.error) });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (user) {
    const token = createToken();
    // Only the newest link works: requesting another one cancels the earlier ones.
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
    await prisma.passwordResetToken.create({
      data: {
        id: hashToken(token),
        userId: user.id,
        expiresAt: new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000),
      },
    });
    const link = `${config.auth.appUrl}/admin/reset-password?token=${token}`;
    // Not awaited: the answer comes back as fast whether or not the account exists.
    sendEmail({
      to: user.email,
      subject: "Reset your Acme Gadgets admin password",
      text:
        `Someone asked to reset the password for this account on the Acme Gadgets support demo.\n\n` +
        `Set a new password here (the link works once, for ${RESET_LINK_MINUTES} minutes):\n${link}\n\n` +
        `If it wasn't you, ignore this email: your password stays the same.`,
    }).catch((err: unknown) => console.error("Password reset email failed:", err));
  }

  // The same answer either way, so this form can't be used to find out who has an account.
  res.json({ ok: true });
});

const resetBody = z.object({ token: z.string().min(1).max(200), password });

authRouter.post("/reset-password", emailLimiter, async (req, res) => {
  const parsed = resetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: firstError(parsed.error) });
    return;
  }

  const tokenId = hashToken(parsed.data.token);
  const passwordHash = await hashPassword(parsed.data.password);

  // One transaction: claiming the link, the new password and logging out every old session
  // (someone who knew the old password may still be logged in) all happen, or none do.
  // The claim is a conditional update, so two requests racing with the same link can't both win.
  const userId = await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: { id: tokenId, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) return null;
    const reset = await tx.passwordResetToken.findUniqueOrThrow({ where: { id: tokenId } });
    await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: reset.userId } });
    return reset.userId;
  });
  if (!userId) {
    res
      .status(400)
      .json({ error: "This reset link is invalid or has expired. Please ask for a new one." });
    return;
  }

  // Log this browser in with the new password, so the user lands back in the panel.
  await startSession(res, userId);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, email: true, role: true },
  });
  res.json({ user });
});
