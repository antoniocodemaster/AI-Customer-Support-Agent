import { request } from "./http";

/**
 * The facts that the store page and the agent's documents share. Prices are strings ("5.99")
 * to stay exact, and times are ranges of business days ("3–5").
 */
export type StorePolicy = {
  returnWindowDays: number;
  returnShippingFee: string;
  refundDays: string;
  freeShippingMinimum: string;
  standardShippingFee: string;
  standardShippingDays: string;
  expressShippingFee: string;
  expressShippingDays: string;
  warrantyYears: number;
};

export const getStorePolicy = () => request<StorePolicy>("/api/store-policy");

/** Admins only. Also re-embeds the agent's documents that mention a changed value. */
export const updateStorePolicy = (policy: StorePolicy) =>
  request<StorePolicy>("/api/admin/store-policy", {
    method: "PATCH",
    body: JSON.stringify(policy),
  });
