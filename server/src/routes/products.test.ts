import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../app";
import { prisma } from "../db";
import { resetDatabase } from "../test/db";

const cable = {
  id: "cable",
  name: "Cable",
  description: "2 m.",
  price: "7.25",
  category: "accessories",
  imageUrl: "/images/products/cable.svg",
} as const;
const phoneCase = { ...cable, id: "case", name: "Case" };
const watch = { ...cable, id: "watch", name: "Watch", price: "199.00" };

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/products", () => {
  it("lists the products to anyone, most expensive first, with exact prices", async () => {
    await prisma.product.createMany({ data: [phoneCase, cable, watch] });

    const res = await request(app).get("/api/products");

    expect(res.status).toBe(200);
    // The cable and the case cost the same, so their names decide.
    expect(res.body).toEqual([watch, cable, phoneCase]);
  });

  it("answers with an empty list when there are no products", async () => {
    const res = await request(app).get("/api/products");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
