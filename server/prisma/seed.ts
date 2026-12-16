import { readFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const orders = [
  {
    id: "ORD-1001",
    customerEmail: "alex@example.com",
    status: "shipped",
    items: [{ name: "Wireless Headphones", qty: 1 }],
    total: 89.99,
    carrier: "UPS",
    trackingCode: "1Z999AA10123456784",
  },
  {
    id: "ORD-1002",
    customerEmail: "sam@example.com",
    status: "processing",
    items: [
      { name: "USB-C Cable", qty: 2 },
      { name: "Phone Case", qty: 1 },
    ],
    total: 34.5,
  },
  {
    id: "ORD-1003",
    customerEmail: "jordan@example.com",
    status: "delivered",
    items: [{ name: "Smart Watch", qty: 1 }],
    total: 199,
    carrier: "FedEx",
    trackingCode: "794644790132",
  },
  {
    id: "ORD-1004",
    customerEmail: "taylor@example.com",
    status: "cancelled",
    items: [{ name: "Bluetooth Speaker", qty: 1 }],
    total: 59.99,
  },
];

// Starter text for the knowledge base, read from server/knowledge/<id>.md.
const documents = [
  { id: "returns", title: "Returns and refunds" },
  { id: "shipping", title: "Shipping" },
  { id: "warranty-and-payments", title: "Warranty and payments" },
];

async function main() {
  for (const order of orders) {
    await prisma.order.upsert({ where: { id: order.id }, update: order, create: order });
  }
  console.log(`Seeded ${orders.length} orders.`);

  const data = await Promise.all(
    documents.map(async ({ id, title }) => ({
      id,
      title,
      content: await readFile(new URL(`../knowledge/${id}.md`, import.meta.url), "utf8"),
    })),
  );
  // skipDuplicates: documents are edited in the admin panel, so seeding again must not undo that.
  const { count } = await prisma.document.createMany({ data, skipDuplicates: true });
  console.log(`Added ${count} documents (${data.length - count} already there, left unchanged).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
