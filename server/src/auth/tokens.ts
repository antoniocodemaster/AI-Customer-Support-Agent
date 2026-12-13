import { createHash, randomBytes } from "node:crypto";

/** A random 256-bit token for a cookie or an emailed link. Impossible to guess. */
export const createToken = () => randomBytes(32).toString("hex");

/** What the database stores instead of the token itself. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
