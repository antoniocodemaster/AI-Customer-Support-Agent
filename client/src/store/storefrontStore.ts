import { create } from "zustand";

export type ProductCategory = "audio" | "wearables" | "accessories";

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  audio: "Audio",
  wearables: "Wearables",
  accessories: "Accessories",
};

type StorefrontState = {
  /** The category the product grid shows, or "all". Shared by the grid's filter buttons and the footer's Shop links. */
  category: ProductCategory | "all";
  setCategory: (category: ProductCategory | "all") => void;
};

export const useStorefrontStore = create<StorefrontState>((set) => ({
  category: "all",
  setCategory: (category) => set({ category }),
}));
