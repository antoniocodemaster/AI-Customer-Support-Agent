/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Forward API calls to the Express server so the browser sees one origin.
    proxy: { "/api": "http://localhost:3001" },
  },
  // Vitest reads this same file, so tests compile JSX with the same React plugin as the app.
  test: {
    // jsdom simulates a browser (DOM, events, localStorage) inside Node.
    environment: "jsdom",
    // Tests live next to the code they test, e.g. src/utils/format.test.ts.
    include: ["src/**/*.test.{ts,tsx}"],
    // Runs before every test file: jest-dom matchers, and a clean DOM and localStorage after each test.
    setupFiles: ["src/test/setup.ts"],
  },
});
