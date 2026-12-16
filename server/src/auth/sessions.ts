import type { Role } from "@prisma/client";
import type { Request, Response } from "express";
import { config } from "../config";
import { prisma } from "../db";
import { createToken, hashToken } from "./tokens";

const COOKIE_NAME = "session";
const SESSION_DAYS = 7;

export type AuthUser = { id: string; email: string; role: Role };

/** Creates a session row and sets the httpOnly cookie that carries its token. */
export const startSession = async (res: Response, userId: string) => {
  const token = createToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { id: hashToken(token), userId, expiresAt } });

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true, // page JavaScript can't read it, so an XSS bug can't steal it
    sameSite: "lax", // not sent on requests other sites make in the background (CSRF)
    secure: config.auth.appUrl.startsWith("https://"), // HTTPS only on the live demo
    path: "/",
    expires: expiresAt,
  });
};

/**
 * Where a request carries its session token. Only the cookie for now. A mobile app would send
 * `Authorization: Bearer <token>` instead: reading that header here is all the server would need.
 */
export const getSessionToken = (req: Request): string | undefined => {
  for (const part of req.headers.cookie?.split(";") ?? []) {
    const [name, ...rest] = part.trim().split("=");
    if (name !== COOKIE_NAME) continue;
    try {
      return decodeURIComponent(rest.join("="));
    } catch {
      // A malformed value (e.g. "%E0") can't be one of our tokens: treat it as logged out
      // instead of letting the URIError turn every request into a 500.
      return undefined;
    }
  }
  return undefined;
};

/** The logged-in user, or null when the token is missing, unknown or expired. */
export const getSessionUser = async (req: Request): Promise<AuthUser | null> => {
  const token = getSessionToken(req);
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: { select: { id: true, email: true, role: true } } },
  });
  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  return session.user;
};

/** Logout: deletes this browser's session, so the token stops working everywhere at once. */
export const endSession = async (req: Request, res: Response) => {
  const token = getSessionToken(req);
  if (token) await prisma.session.deleteMany({ where: { id: hashToken(token) } });
  res.clearCookie(COOKIE_NAME, { path: "/" });
};
