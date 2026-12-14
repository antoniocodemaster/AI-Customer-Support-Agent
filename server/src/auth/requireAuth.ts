import type { RequestHandler } from "express";
import { getSessionUser, type AuthUser } from "./sessions";

declare global {
  namespace Express {
    interface Locals {
      /** Set by requireAuth on the routes it protects. */
      user?: AuthUser;
    }
  }
}

/** Rejects the request with 401 unless it carries a valid session. */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Please log in to do that." });
    return;
  }
  res.locals.user = user;
  next();
};
