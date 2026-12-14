import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The server runs on Node, not in a browser, so no DOM emulation is needed.
    environment: "node",
    // Tests live next to the code they test, e.g. src/auth/tokens.test.ts.
    include: ["src/**/*.test.ts"],
    // Each test file runs in its own module scope, so mocks and in-memory state
    // (like the auth rate limiters) never leak from one file to another.
    isolate: true,
  },
});
