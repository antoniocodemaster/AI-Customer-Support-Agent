import { describe, expect, it } from "vitest";
import { formatCurrency, truncate } from "./format";

describe("formatCurrency", () => {
  // Totals arrive from the API as strings (exact decimals from Postgres).
  it.each([
    ["34.5", "$34.50"],
    ["129", "$129.00"],
    ["0", "$0.00"],
    ["1249.99", "$1,249.99"],
  ])("formats %s as %s", (amount, expected) => {
    expect(formatCurrency(amount)).toBe(expected);
  });
});

describe("truncate", () => {
  it("leaves text at or under the limit unchanged", () => {
    expect(truncate("short", 10)).toBe("short");
    expect(truncate("exactly10!", 10)).toBe("exactly10!");
  });

  it("cuts longer text to exactly the limit, ending in an ellipsis", () => {
    const result = truncate("this sentence is too long", 10);
    expect(result).toBe("this sent…");
    expect(result).toHaveLength(10);
  });

  it("defaults to 80 characters", () => {
    expect(truncate("a".repeat(80))).toHaveLength(80);
    expect(truncate("a".repeat(81))).toBe(`${"a".repeat(79)}…`);
  });
});
