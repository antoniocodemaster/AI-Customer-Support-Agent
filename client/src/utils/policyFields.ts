import type { StorePolicy } from "../api/storePolicy";

type PolicyField = { key: keyof StorePolicy; label: string };

// In the order the admin panel shows them. Documents use each key as a placeholder: {{key}}.
export const POLICY_FIELDS: PolicyField[] = [
  { key: "returnWindowDays", label: "Return window (days)" },
  { key: "returnShippingFee", label: "Return shipping fee ($)" },
  { key: "refundDays", label: "Refund time (business days)" },
  { key: "freeShippingMinimum", label: "Free shipping over ($)" },
  { key: "standardShippingFee", label: "Standard shipping fee ($)" },
  { key: "standardShippingDays", label: "Standard delivery (business days)" },
  { key: "expressShippingFee", label: "Express shipping fee ($)" },
  { key: "expressShippingDays", label: "Express delivery (business days)" },
  { key: "warrantyYears", label: "Warranty (years)" },
];
