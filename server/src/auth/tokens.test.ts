import { describe, expect, it } from "vitest";
import { createToken, hashToken } from "./tokens";

describe("createToken", () => {
  it("returns 64 hex characters (256 random bits)", () => {
    expect(createToken()).toMatch(/^[0-9a-f]{64}$/);
  });

  it("returns a different token every time", () => {
    expect(createToken()).not.toBe(createToken());
  });
});

describe("hashToken", () => {
  it("is deterministic, so a cookie's token can be looked up by its hash", () => {
    const token = createToken();
    expect(hashToken(token)).toBe(hashToken(token));
  });

  it("never stores the token itself", () => {
    const token = createToken();
    expect(hashToken(token)).not.toBe(token);
  });

  it("gives different tokens different hashes", () => {
    expect(hashToken(createToken())).not.toBe(hashToken(createToken()));
  });
});
