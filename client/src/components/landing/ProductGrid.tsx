import { ProductCard } from "./ProductCard";
import { UsbCableIcon } from "../../icons/UsbCableIcon";

// The products in the seeded orders (server/prisma/seed.ts), priced to match their order totals.
const PRODUCTS = [
  {
    name: "Wireless Headphones",
    price: 89.99,
    emoji: "🎧",
    blurb: "Over-ear, noise cancelling, 30-hour battery.",
  },
  {
    name: "Smart Watch",
    price: 199,
    emoji: "⌚",
    blurb: "Heart rate, sleep tracking and a week of battery.",
  },
  {
    name: "Bluetooth Speaker",
    price: 59.99,
    emoji: "🔊",
    blurb: "Pocket-sized, splash resistant, surprisingly loud.",
  },
  { name: "Phone Case", price: 20, emoji: "📱", blurb: "Slim, grippy, drop tested." },
  {
    name: "USB-C Cable",
    price: 7.25,
    icon: <UsbCableIcon className="h-20 w-20" />,
    blurb: "Braided, 2 m, fast charging. Buy two, lose one.",
  },
];

export const ProductGrid = () => {
  return (
    <section id="products" className="scroll-mt-20 px-6 lg:px-12 2xl:px-20 py-16">
      <h2 className="text-2xl font-bold tracking-tight text-slate-900">Best sellers</h2>
      <p className="mt-2 text-slate-600">Questions about a product? Ask our assistant.</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5">
        {PRODUCTS.map((p) => (
          <ProductCard key={p.name} {...p} />
        ))}
      </div>
    </section>
  );
};
