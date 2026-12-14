// Adds DOM matchers such as toBeInTheDocument() and toBeDisabled() to Vitest's expect.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  // Unmount whatever a test rendered, so the next test starts with an empty page.
  // (Testing Library only does this by itself when Vitest's globals are on; they're off here.)
  cleanup();
  // chatStore keeps the conversation ID in localStorage: don't let one test's ID leak into the next.
  localStorage.clear();
});
