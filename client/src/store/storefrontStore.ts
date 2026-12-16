import { create } from "zustand";
import { getProducts, type Product, type ProductCategory } from "../api/products";
import { getStorePolicy, type StorePolicy } from "../api/storePolicy";

type StorefrontState = {
  /** The category the product grid shows, or "all". Shared by the grid's filter buttons and the footer's Shop links. */
  category: ProductCategory | "all";
  setCategory: (category: ProductCategory | "all") => void;
  /** Undefined until loaded, or if loading failed (see productsFailed). */
  products?: Product[];
  productsFailed: boolean;
  loadProducts: () => Promise<void>;
  /** Undefined until loaded, or if loading failed: the page then shows copy without numbers. */
  policy?: StorePolicy;
  loadPolicy: () => Promise<void>;
};

export const useStorefrontStore = create<StorefrontState>((set) => ({
  category: "all",
  setCategory: (category) => set({ category }),
  productsFailed: false,
  loadProducts: async () => {
    try {
      set({ products: await getProducts(), productsFailed: false });
    } catch {
      // No products is better than prices that may be out of date.
      set({ products: undefined, productsFailed: true });
    }
  },
  loadPolicy: async () => {
    try {
      set({ policy: await getStorePolicy() });
    } catch {
      // Leaving numbers out is better than showing ones that may be wrong.
      set({ policy: undefined });
    }
  },
}));
