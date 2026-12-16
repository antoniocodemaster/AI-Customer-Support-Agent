import type { StorePolicy } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";

// The facts that both the store page and the agent's documents state, such as the return window.
// Each is stored once, in the single StorePolicy row. Documents refer to them with placeholders
// like {{returnWindowDays}}, filled in before the text is embedded.

const money = z
  .string()
  .regex(/^\d{1,4}(\.\d{1,2})?$/, "Prices must look like 5 or 5.99.")
  .transform((v) => Number(v).toFixed(2));

/** "3–5" or "2". A plain hyphen is accepted and stored as an en dash. */
const dayRange = z
  .string()
  .trim()
  .regex(/^\d{1,2}([-–]\d{1,2})?$/, "Delivery and refund times must look like 2 or 3–5.")
  .transform((v) => v.replace("-", "–"));

// From 2, because the text around it says "days".
const RETURN_WINDOW_MESSAGE = "The return window must be a whole number from 2 to 365.";
const WARRANTY_MESSAGE = "The warranty must be a whole number from 1 to 10.";

export const policyValuesSchema = z.object({
  returnWindowDays: z
    .int(RETURN_WINDOW_MESSAGE)
    .min(2, RETURN_WINDOW_MESSAGE)
    .max(365, RETURN_WINDOW_MESSAGE),
  returnShippingFee: money,
  refundDays: dayRange,
  freeShippingMinimum: money,
  standardShippingFee: money,
  standardShippingDays: dayRange,
  expressShippingFee: money,
  expressShippingDays: dayRange,
  warrantyYears: z.int(WARRANTY_MESSAGE).min(1, WARRANTY_MESSAGE).max(10, WARRANTY_MESSAGE),
});

/** What the API sends and accepts. Prices are strings, like order totals, to stay exact. */
export type PolicyValues = z.infer<typeof policyValuesSchema>;

const toPolicyValues = (row: StorePolicy): PolicyValues => ({
  returnWindowDays: row.returnWindowDays,
  returnShippingFee: row.returnShippingFee.toFixed(2),
  refundDays: row.refundDays,
  freeShippingMinimum: row.freeShippingMinimum.toFixed(2),
  standardShippingFee: row.standardShippingFee.toFixed(2),
  standardShippingDays: row.standardShippingDays,
  expressShippingFee: row.expressShippingFee.toFixed(2),
  expressShippingDays: row.expressShippingDays,
  warrantyYears: row.warrantyYears,
});

/** The row is created by its migration, so a missing one is a broken database, not a normal state. */
export async function getPolicyValues(): Promise<PolicyValues> {
  return toPolicyValues(await prisma.storePolicy.findUniqueOrThrow({ where: { id: 1 } }));
}

/** "50.00" → "$50", "5.99" → "$5.99" */
const price = (amount: string) => `$${amount.replace(/\.00$/, "")}`;

const placeholderText = (values: PolicyValues): Record<string, string> => ({
  returnWindowDays: String(values.returnWindowDays),
  returnShippingFee: price(values.returnShippingFee),
  refundDays: values.refundDays,
  freeShippingMinimum: price(values.freeShippingMinimum),
  standardShippingFee: price(values.standardShippingFee),
  standardShippingDays: values.standardShippingDays,
  expressShippingFee: price(values.expressShippingFee),
  expressShippingDays: values.expressShippingDays,
  warrantyYears: String(values.warrantyYears),
});

const PLACEHOLDER = /\{\{(.*?)\}\}/g;

/** Placeholders in the text that match no policy value, e.g. a typo. Refused when saving. */
export function unknownPlaceholders(content: string): string[] {
  const names = [...content.matchAll(PLACEHOLDER)].map((m) => m[1].trim());
  return names.filter((name) => !Object.hasOwn(policyValuesSchema.shape, name));
}

/** The text the agent and the Knowledge page show: every placeholder replaced by its value. */
export function fillPlaceholders(content: string, values: PolicyValues): string {
  const text = placeholderText(values);
  return content.replace(PLACEHOLDER, (match, name: string) => {
    const key = name.trim();
    return Object.hasOwn(text, key) ? text[key] : match;
  });
}
