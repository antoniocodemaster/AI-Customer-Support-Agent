import { describe, expect, it } from "vitest";
import { fillPlaceholders, policyValuesSchema, unknownPlaceholders } from "./storePolicy";

const values = {
  returnWindowDays: 30,
  returnShippingFee: "6.99",
  refundDays: "5–7",
  freeShippingMinimum: "50.00",
  standardShippingFee: "5.99",
  standardShippingDays: "3–5",
  expressShippingFee: "14.99",
  expressShippingDays: "1–2",
  warrantyYears: 1,
};

describe("fillPlaceholders", () => {
  it("fills in numbers, ranges and prices the way a person would write them", () => {
    expect(
      fillPlaceholders(
        "{{returnWindowDays}} days, {{ refundDays }} days, {{freeShippingMinimum}}, {{standardShippingFee}}",
        values,
      ),
    ).toBe("30 days, 5–7 days, $50, $5.99");
  });

  it("leaves text without placeholders alone", () => {
    expect(fillPlaceholders("It costs $5 {really}.", values)).toBe("It costs $5 {really}.");
  });
});

describe("unknownPlaceholders", () => {
  it("finds names that aren't policy values, including ones every object has", () => {
    expect(unknownPlaceholders("{{returnWindowDays}} {{returnDays}} {{constructor}} {{}}")).toEqual(
      ["returnDays", "constructor", ""],
    );
  });
});

describe("policyValuesSchema", () => {
  it("normalizes prices and ranges", () => {
    const parsed = policyValuesSchema.parse({
      ...values,
      expressShippingFee: "15",
      refundDays: "5-7",
    });
    expect(parsed).toMatchObject({ expressShippingFee: "15.00", refundDays: "5–7" });
  });

  // These values go into text the agent repeats to customers, so nothing free-form gets in.
  it.each([
    { returnWindowDays: 1 },
    { returnWindowDays: 10.5 },
    { returnWindowDays: "10" },
    { expressShippingFee: "-5" },
    { expressShippingFee: "free" },
    { refundDays: "a few" },
    { warrantyYears: 0 },
  ])("refuses %j", (change) => {
    expect(policyValuesSchema.safeParse({ ...values, ...change }).success).toBe(false);
  });
});
