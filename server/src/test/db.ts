import type { Role } from "@prisma/client";
import type { Response } from "supertest";
import { hashPassword } from "../auth/password";
import { prisma } from "../db";

/**
 * Empties every table, so each test starts from a known state and no test depends on
 * what another one left behind. TRUNCATE is much faster than deleting row by row, and
 * CASCADE follows the foreign keys. The table list is a fixed string, with no input in it.
 * guardTestDatabase.ts has already made sure this is the _test database.
 */
export async function resetDatabase() {
  await prisma.$executeRaw`
    TRUNCATE "User", "Session", "PasswordResetToken", "Document", "DocumentChunk", "StorePolicy",
             "Conversation", "Message", "Ticket", "Order", "Product" CASCADE
  `;
  // The app expects this row to exist (its migration adds it). Empty data: the schema's defaults.
  await prisma.storePolicy.create({ data: {} });
}

/** Creates a user straight in the database, skipping the signup route (and its rate limit). */
export async function createUser(
  email = "staff@example.com",
  password = "correct-password",
  role: Role = "user",
) {
  const user = await prisma.user.create({
    data: { email, passwordHash: await hashPassword(password), role },
  });
  return { ...user, password };
}

/** The value of the session cookie a response sets, or undefined. */
export function sessionCookie(res: Response): string | undefined {
  const cookies: string[] = res.get("Set-Cookie") ?? [];
  return cookies.find((c) => c.startsWith("session="));
}

/** Just the token from a Set-Cookie header like "session=abc; Path=/; HttpOnly". */
export const tokenFrom = (setCookie: string) => setCookie.split(";")[0].slice("session=".length);
