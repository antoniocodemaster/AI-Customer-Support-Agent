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

async function main() {
  for (const order of orders) {
    await prisma.order.upsert({ where: { id: order.id }, update: order, create: order });
  }
  console.log(`Seeded ${orders.length} orders.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
