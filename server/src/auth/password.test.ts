import { describe, expect, it } from "vitest";
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from "./password";

describe("hashPassword / verifyPassword", () => {
  it("accepts the password that was hashed", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
  });

  it("rejects a different password", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse batterY", stored)).toBe(false);
  });

  it("stores salt:hash in hex, never the password itself", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(stored).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(stored).not.toContain("correct horse battery");
  });

  it("salts every hash, so the same password gives different hashes", async () => {
    const a = await hashPassword("same password");
    const b = await hashPassword("same password");
    expect(a).not.toBe(b);
    expect(await verifyPassword("same password", a)).toBe(true);
    expect(await verifyPassword("same password", b)).toBe(true);
  });

  it.each(["", "no-colon", ":", "abcd:", ":abcd"])(
    "returns false for a malformed stored hash (%j) instead of throwing",
    async (stored) => {
      expect(await verifyPassword("anything", stored)).toBe(false);
    },
  );

  it("returns false when the stored hash has the wrong length", async () => {
    const [salt] = (await hashPassword("x")).split(":");
    expect(await verifyPassword("x", `${salt}:abcd`)).toBe(false);
  });
});

describe("DUMMY_PASSWORD_HASH", () => {
  // Login checks this hash when the email is unknown, so that path costs one scrypt call too.
  it("is a real scrypt hash that no ordinary password matches", async () => {
    expect(DUMMY_PASSWORD_HASH).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(await verifyPassword("password123", DUMMY_PASSWORD_HASH)).toBe(false);
  });
});
