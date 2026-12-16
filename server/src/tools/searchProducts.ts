import type { Prisma, ProductCategory } from "@prisma/client";
import { prisma } from "../db";

export type ProductFilters = {
  query?: string | null;
  category?: ProductCategory | null;
  maxPrice?: number | null;
};

// Keeps a tool result small for the model if the catalog grows. "total" says when there are more.
const MAX_RESULTS = 20;

const findProducts = (where: Prisma.ProductWhereInput) =>
  prisma.product.findMany({ where, orderBy: [{ price: "desc" }, { name: "asc" }] });

/**
 * Plain SQL filters rather than embeddings: "under $50" needs an exact answer, and there is no
 * index to keep up to date when a product changes. With no filters, it returns every product.
 */
export async function searchProducts({ query, category, maxPrice }: ProductFilters) {
  const filters: Prisma.ProductWhereInput = {
    category: category ?? undefined,
    price: maxPrice == null ? undefined : { lte: maxPrice },
  };
  // Every word must appear in the name or the description, in any order.
  const words = query?.match(/[\p{L}\p{N}]+/gu) ?? [];
  const textMatch: Prisma.ProductWhereInput = {
    AND: words.map((word) => ({
      OR: [
        { name: { contains: word, mode: "insensitive" } },
        { description: { contains: word, mode: "insensitive" } },
      ],
    })),
  };

  let products = await findProducts({ ...filters, ...textMatch });
  let note: string | undefined;
  if (products.length === 0 && words.length > 0) {
    // Words miss things that meaning wouldn't ("speakers", "something for music"). Show the model
    // what there is, so it can pick a match itself instead of telling the customer we have none.
    products = await findProducts(filters);
    note =
      "No product contains those words. These are the products that match the other filters: " +
      "only suggest one if it really fits.";
  }

  return {
    total: products.length,
    products: products.slice(0, MAX_RESULTS).map((p) => ({
      name: p.name,
      description: p.description,
      price: `$${p.price.toFixed(2)}`,
      category: p.category,
    })),
    ...(note && { note }),
  };
}
