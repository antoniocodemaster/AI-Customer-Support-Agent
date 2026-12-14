import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError, request } from "./http";

// request() is the one place that talks to fetch. Here fetch itself is replaced, so these tests
// check how responses become data or errors. The store tests mock the API modules instead.
const respond = (status: number, body: string) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body, { status })),
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("request", () => {
  it("returns the parsed JSON body", async () => {
    respond(200, JSON.stringify({ ok: true }));
    expect(await request("/api/thing")).toEqual({ ok: true });
  });

  it("sends JSON headers and keeps the caller's method, body and extra headers", async () => {
    respond(200, "{}");

    await request("/api/thing", {
      method: "POST",
      body: '{"a":1}',
      headers: { "X-Extra": "yes" },
    });

    expect(fetch).toHaveBeenCalledWith("/api/thing", {
      method: "POST",
      body: '{"a":1}',
      headers: { "Content-Type": "application/json", "X-Extra": "yes" },
    });
  });

  it("throws an HttpError with the server's message and status", async () => {
    respond(401, JSON.stringify({ error: "Please log in to do that." }));

    const error = await request("/api/admin/tickets/1").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ message: "Please log in to do that.", status: 401 });
  });

  it("falls back to a generic message when the error body isn't JSON", async () => {
    respond(502, "<html>Bad Gateway</html>");
    await expect(request("/api/chat")).rejects.toMatchObject({
      message: "Request failed (502)",
      status: 502,
    });
  });
});
