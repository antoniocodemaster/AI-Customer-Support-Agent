import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import { defineConfig } from "vitest/config";

// Test settings come from .env.test. They are set before any test file loads, and
// `dotenv/config` in config.ts never overwrites a variable that is already set, so
// nothing from your dev server/.env leaks in.
const testEnv = parse(readFileSync(new URL("./.env.test", import.meta.url)));

export default defineConfig({
  test: {
    // The server runs on Node, not in a browser, so no DOM emulation is needed.
    environment: "node",
    // Tests live next to the code they test, e.g. src/auth/tokens.test.ts.
    include: ["src/**/*.test.ts"],
    // Each test file runs in its own module scope, so mocks and in-memory state
    // (like the auth rate limiters) never leak from one file to another.
    isolate: true,
    // Run test files one after another instead of in parallel. The database tests share one
    // test database and empty it before each test, so two files running at once would delete
    // each other's rows. The unit tests are fast enough that this costs well under a second.
    fileParallelism: false,
    env: testEnv,
    // Runs before every test file: refuses to start against a database not meant for tests.
    setupFiles: ["src/test/guardTestDatabase.ts"],
  },
});
