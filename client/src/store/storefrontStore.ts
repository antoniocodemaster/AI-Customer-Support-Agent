import { create } from "zustand";
import { getStorePolicy, type StorePolicy } from "../api/storePolicy";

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
  /** Undefined until loaded, or if loading failed: the page then shows copy without numbers. */
  policy?: StorePolicy;
  loadPolicy: () => Promise<void>;
};

export const useStorefrontStore = create<StorefrontState>((set) => ({
  category: "all",
  setCategory: (category) => set({ category }),
  loadPolicy: async () => {
    try {
      set({ policy: await getStorePolicy() });
    } catch {
      // Leaving numbers out is better than showing ones that may be wrong.
      set({ policy: undefined });
    }
  },
}));
