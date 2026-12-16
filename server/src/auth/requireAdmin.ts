import type { RequestHandler } from "express";

/**
 * Rejects the request with 403 unless the logged-in user is an admin. Runs after requireAuth,
 * which loads the user from the database on every request, so a role change applies at once.
 */
export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== "admin") {
    res.status(403).json({ error: "Only admin accounts can do that." });
    return;
  }
  next();
};
