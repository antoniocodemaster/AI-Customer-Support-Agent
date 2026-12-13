import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Passwords are hashed with scrypt, built into Node. It is deliberately slow and memory-hungry,
// so guessing passwords from a stolen hash is expensive. Each password gets its own random salt,
// so two users with the same password get different hashes.
const KEY_LENGTH = 64;

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key)));
  });

/** Returns "salt:hash" in hex, ready to store. */
export const hashPassword = async (password: string) => {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
};

export const verifyPassword = async (password: string, stored: string) => {
  const [saltHex, keyHex] = stored.split(":");
  if (!saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = await derive(password, Buffer.from(saltHex, "hex"));
  // Constant-time comparison: how long it takes doesn't reveal how many bytes matched.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

// Checked when the email has no account, so a wrong email takes as long as a wrong password
// and response times don't reveal which emails are registered.
export const DUMMY_PASSWORD_HASH = await hashPassword(randomBytes(16).toString("hex"));
