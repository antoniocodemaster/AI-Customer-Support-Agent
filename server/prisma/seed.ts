import { PrismaClient, type Prisma } from "@prisma/client";

const prisma = new PrismaClient();

// The store's products. There is no editor for them yet, so this is where they are changed:
// seeding again updates the database. The sample orders below use the same names and prices.
const products: Prisma.ProductCreateInput[] = [
  {
    id: "wireless-headphones",
    name: "Wireless Headphones",
    description: "Over-ear, noise cancelling, 30-hour battery.",
    price: 89.99,
    category: "audio",
    imageUrl: "/images/products/wireless-headphones.svg",
  },
  {
    id: "smart-watch",
    name: "Smart Watch",
    description: "Heart rate, sleep tracking and a week of battery.",
    price: 199,
    category: "wearables",
    imageUrl: "/images/products/smart-watch.svg",
  },
  {
    id: "bluetooth-speaker",
    name: "Bluetooth Speaker",
    description: "Pocket-sized, splash resistant, surprisingly loud.",
    price: 59.99,
    category: "audio",
    imageUrl: "/images/products/bluetooth-speaker.svg",
  },
  {
    id: "phone-case",
    name: "Phone Case",
    description: "Slim, grippy, drop tested.",
    price: 20,
    category: "accessories",
    imageUrl: "/images/products/phone-case.svg",
  },
  {
    id: "usb-c-cable",
    name: "USB-C Cable",
    description: "Braided, 2 m, fast charging. Buy two, lose one.",
    price: 7.25,
    category: "accessories",
    imageUrl: "/images/products/usb-c-cable.svg",
  },
];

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

// Starter policy documents, in Markdown. Placeholders like {{returnWindowDays}} are filled in with
// the StorePolicy values, whose starting numbers are the defaults in schema.prisma.
const documents = [
  {
    id: "returns",
    title: "Returns and refunds",
    content: `# Returns and refunds

Customers can return most items within {{returnWindowDays}} days of delivery for a full refund. Items must be in their original packaging with all accessories.

Opened headphones and earbuds can be returned only if they are defective, for hygiene reasons.

To start a return, the customer contacts support with their order ID. A human agent emails a prepaid return label. Return shipping is free for defective items and {{returnShippingFee}} otherwise, deducted from the refund.

Refunds go back to the original payment method within {{refundDays}} business days after the warehouse receives the item.

Orders that are still "processing" can be cancelled for a full refund. Once an order has shipped, it must be returned instead.`,
  },
  {
    id: "shipping",
    title: "Shipping",
    content: `# Shipping

Acme Gadgets ships to the United States and Canada. Orders placed before 2 p.m. Eastern Time on a business day ship the same day; later orders ship the next business day.

Standard shipping takes {{standardShippingDays}} business days and is free on orders over {{freeShippingMinimum}}. Orders under {{freeShippingMinimum}} pay a flat {{standardShippingFee}}.

Express shipping takes {{expressShippingDays}} business days and costs {{expressShippingFee}} for any order size.

Once an order ships, the customer receives an email with the carrier (UPS or FedEx) and a tracking code. Tracking can take up to 24 hours to show movement.

If a package is marked delivered but the customer can't find it, they should check with neighbors and their building's mail room, then wait 48 hours. If it still hasn't turned up, a human agent opens a carrier claim.`,
  },
  {
    id: "warranty-and-payments",
    title: "Warranty and payments",
    content: `# Warranty

All products carry a {{warrantyYears}}-year limited warranty against manufacturing defects, starting on the delivery date. Accidental damage, water damage and normal wear are not covered.

For a warranty claim, the customer provides the order ID and a short description or photo of the problem. A human agent reviews the claim and arranges a repair or replacement.

# Payments

We accept Visa, Mastercard, American Express, PayPal and Apple Pay. Cards are charged when the order ships, not when it is placed.

Prices are in US dollars. Canadian customers may be charged import duties by the carrier on delivery.

# Contact

Human support is available Monday to Friday, 9 a.m. to 6 p.m. Eastern Time. Tickets opened outside those hours are answered the next business day.`,
  },
];

async function main() {
  for (const product of products) {
    await prisma.product.upsert({ where: { id: product.id }, update: product, create: product });
  }
  console.log(`Seeded ${products.length} products.`);

  for (const order of orders) {
    await prisma.order.upsert({ where: { id: order.id }, update: order, create: order });
  }
  console.log(`Seeded ${orders.length} orders.`);

  // skipDuplicates: documents are edited in the admin panel, so seeding again must not undo that.
  const { count } = await prisma.document.createMany({ data: documents, skipDuplicates: true });
  console.log(
    `Added ${count} documents (${documents.length - count} already there, left unchanged).`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
