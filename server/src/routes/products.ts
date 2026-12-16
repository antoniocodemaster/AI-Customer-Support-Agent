import { Router } from "express";
import { prisma } from "../db";

// Public and read-only: the store page and the admin panel show the same list.
export const productsRouter = Router();

productsRouter.get("/", async (_req, res) => {
  const products = await prisma.product.findMany({
    // Most expensive first. The name settles ties, so the order never changes between requests.
    orderBy: [{ price: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      category: true,
      imageUrl: true,
    },
  });
  // Prices are sent as strings ("7.25") to stay exact, like the order totals.
  res.json(products.map((p) => ({ ...p, price: p.price.toFixed(2) })));
});
