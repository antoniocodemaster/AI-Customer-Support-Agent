import type { ProductCategory } from "../api/products";

/** In the order the store shows them. */
export const PRODUCT_CATEGORIES: ProductCategory[] = ["audio", "wearables", "accessories"];

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  audio: "Audio",
  wearables: "Wearables",
  accessories: "Accessories",
};
