import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../db";
import { resetDatabase } from "../test/db";
import { searchProducts, type ProductFilters } from "./searchProducts";

beforeEach(async () => {
  await resetDatabase();
  await prisma.product.createMany({
    data: [
      {
        id: "headphones",
        name: "Wireless Headphones",
        description: "Noise cancelling, 30-hour battery.",
        price: 89.99,
        category: "audio",
        imageUrl: "/headphones.svg",
      },
      {
        id: "speaker",
        name: "Bluetooth Speaker",
        description: "Splash resistant.",
        price: 59.99,
        category: "audio",
        imageUrl: "/speaker.svg",
      },
      {
        id: "cable",
        name: "USB-C Cable",
        description: "Braided, 2 m.",
        price: 7.25,
        category: "accessories",
        imageUrl: "/cable.svg",
      },
    ],
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

const namesFor = async (filters: ProductFilters) =>
  (await searchProducts(filters)).products.map((p) => p.name);

describe("searchProducts", () => {
  it("lists every product, most expensive first, when there are no filters", async () => {
    expect(await namesFor({})).toEqual(["Wireless Headphones", "Bluetooth Speaker", "USB-C Cable"]);
  });

  it("gives the model the details it can quote, with the price as text", async () => {
    expect(await searchProducts({ query: "cable" })).toEqual({
      total: 1,
      products: [
        {
          name: "USB-C Cable",
          description: "Braided, 2 m.",
          price: "$7.25",
          category: "accessories",
        },
      ],
    });
  });

  it("finds words in the name or the description, in any order and any case", async () => {
    expect(await namesFor({ query: "HEADPHONES wireless" })).toEqual(["Wireless Headphones"]);
    expect(await namesFor({ query: "noise cancelling headphones" })).toEqual([
      "Wireless Headphones",
    ]);
    expect(await namesFor({ query: "usb-c" })).toEqual(["USB-C Cable"]);
  });

  it("filters by category and by highest price, which is included", async () => {
    expect(await namesFor({ category: "audio" })).toEqual([
      "Wireless Headphones",
      "Bluetooth Speaker",
    ]);
    expect(await namesFor({ maxPrice: 59.99 })).toEqual(["Bluetooth Speaker", "USB-C Cable"]);
    expect(await namesFor({ category: "audio", maxPrice: 60 })).toEqual(["Bluetooth Speaker"]);
  });

  it("shows what else there is, with a note, when no product has those words", async () => {
    const result = await searchProducts({ query: "speakers", category: "audio" });

    expect(result.products.map((p) => p.name)).toEqual([
      "Wireless Headphones",
      "Bluetooth Speaker",
    ]);
    expect(result.note).toContain("No product contains those words");
  });

  it("keeps the price limit even when the words match nothing", async () => {
    expect(await namesFor({ query: "laptop", maxPrice: 10 })).toEqual(["USB-C Cable"]);
  });

  it("returns nothing when the filters match nothing", async () => {
    expect(await searchProducts({ maxPrice: 5 })).toEqual({ total: 0, products: [] });
  });

  it("says how many there are when the list is cut short", async () => {
    await prisma.product.createMany({
      data: Array.from({ length: 22 }, (_, i) => ({
        id: `case-${i}`,
        name: `Case ${i}`,
        description: "Slim.",
        price: 20,
        category: "accessories" as const,
        imageUrl: "/case.svg",
      })),
    });

    const result = await searchProducts({});

    expect(result.total).toBe(25);
    expect(result.products).toHaveLength(20);
  });
});
