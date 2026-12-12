import type { ComponentType } from "react";
import { ProductCard } from "./ProductCard";
import { BluetoothSpeakerIcon } from "../../icons/BluetoothSpeakerIcon";
import { HeadphonesIcon } from "../../icons/HeadphonesIcon";
import { PhoneCaseIcon } from "../../icons/PhoneCaseIcon";
import { SmartWatchIcon } from "../../icons/SmartWatchIcon";
import { UsbCableIcon } from "../../icons/UsbCableIcon";
import {
  CATEGORY_LABELS,
  useStorefrontStore,
  type ProductCategory,
} from "../../store/storefrontStore";

// The products in the seeded orders (server/prisma/seed.ts), priced to match their order totals.
const PRODUCTS: {
  name: string;
  price: number;
  category: ProductCategory;
  Image: ComponentType<{ className?: string }>;
  blurb: string;
}[] = [
  {
    name: "Wireless Headphones",
    price: 89.99,
    category: "audio",
    Image: HeadphonesIcon,
    blurb: "Over-ear, noise cancelling, 30-hour battery.",
  },
  {
    name: "Smart Watch",
    price: 199,
    category: "wearables",
    Image: SmartWatchIcon,
    blurb: "Heart rate, sleep tracking and a week of battery.",
  },
  {
    name: "Bluetooth Speaker",
    price: 59.99,
    category: "audio",
    Image: BluetoothSpeakerIcon,
    blurb: "Pocket-sized, splash resistant, surprisingly loud.",
  },
  {
    name: "Phone Case",
    price: 20,
    category: "accessories",
    Image: PhoneCaseIcon,
    blurb: "Slim, grippy, drop tested.",
  },
  {
    name: "USB-C Cable",
    price: 7.25,
    category: "accessories",
    Image: UsbCableIcon,
    blurb: "Braided, 2 m, fast charging. Buy two, lose one.",
  },
];

const FILTERS: (ProductCategory | "all")[] = ["all", "audio", "wearables", "accessories"];

export const ProductGrid = () => {
  const category = useStorefrontStore((s) => s.category);
  const setCategory = useStorefrontStore((s) => s.setCategory);
  const visible = category === "all" ? PRODUCTS : PRODUCTS.filter((p) => p.category === category);

  return (
    <section id="products" className="page-container scroll-mt-20 py-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Our products</h2>
          <p className="mt-2 text-slate-600">Questions about a product? Ask our assistant.</p>
        </div>
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setCategory(f)}
              aria-pressed={category === f}
              className={
                "rounded-full px-4 py-1.5 text-sm font-medium ring-1 transition motion-reduce:transition-none " +
                (category === f
                  ? "bg-slate-900 text-white ring-slate-900"
                  : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50")
              }
            >
              {f === "all" ? "All" : CATEGORY_LABELS[f]}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {visible.map(({ name, price, blurb, Image }) => (
          <ProductCard
            key={name}
            name={name}
            price={price}
            blurb={blurb}
            image={<Image className="h-28 w-28" />}
          />
        ))}
      </div>
    </section>
  );
};
