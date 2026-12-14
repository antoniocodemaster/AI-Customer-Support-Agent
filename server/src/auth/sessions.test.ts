import type { Request } from "express";
import { describe, expect, it } from "vitest";
import { getSessionToken } from "./sessions";

// getSessionToken only reads req.headers.cookie. Building a full Express Request is a lot
// of noise for that, so the test passes an object with just that header.
const withCookie = (cookie?: string) => ({ headers: { cookie } }) as unknown as Request;

describe("getSessionToken", () => {
  it("returns undefined when there is no Cookie header", () => {
    expect(getSessionToken(withCookie())).toBeUndefined();
  });

  it("reads the session cookie", () => {
    expect(getSessionToken(withCookie("session=abc123"))).toBe("abc123");
  });

  it("finds it among other cookies", () => {
    expect(getSessionToken(withCookie("theme=dark; session=abc123; lang=en"))).toBe("abc123");
  });

  it("ignores cookies whose name only contains 'session'", () => {
    expect(getSessionToken(withCookie("old_session=abc; sessionid=def"))).toBeUndefined();
  });

  it("decodes a URL-encoded value", () => {
    expect(getSessionToken(withCookie("session=a%20b"))).toBe("a b");
  });

  it("treats a malformed URL-encoded value as no session instead of throwing", () => {
    expect(getSessionToken(withCookie("session=%E0"))).toBeUndefined();
  });

  it("keeps '=' signs inside the value", () => {
    expect(getSessionToken(withCookie("session=abc=def"))).toBe("abc=def");
  });
});
