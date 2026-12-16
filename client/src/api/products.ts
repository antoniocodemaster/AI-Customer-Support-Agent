import { request } from "./http";

export type ProductCategory = "audio" | "wearables" | "accessories";

export type Product = {
  id: string;
  name: string;
  description: string;
  /** A string ("7.25") to stay exact. */
  price: string;
  category: ProductCategory;
  /** A file in client/public ("/images/products/…") or a full URL. */
  imageUrl: string;
};

export const getProducts = () => request<Product[]>("/api/products");
