import type { ProductCategory } from "../../api/products";
import { useStorefrontStore } from "../../store/storefrontStore";
import { CATEGORY_LABELS, PRODUCT_CATEGORIES } from "../../utils/productCategories";
import { ProductCard } from "./ProductCard";

const FILTERS: (ProductCategory | "all")[] = ["all", ...PRODUCT_CATEGORIES];

export const ProductGrid = () => {
  const category = useStorefrontStore((s) => s.category);
  const setCategory = useStorefrontStore((s) => s.setCategory);
  const products = useStorefrontStore((s) => s.products);
  const productsFailed = useStorefrontStore((s) => s.productsFailed);
  const visible = products?.filter((p) => category === "all" || p.category === category);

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
      {visible && visible.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        // About as tall as a row of cards, so the page doesn't jump when the products arrive.
        <p
          role="status"
          className="mt-8 flex min-h-80 items-center justify-center rounded-2xl bg-slate-50 px-4 text-center text-slate-500"
        >
          {productsFailed
            ? "We can't show our products right now. Please try again in a moment."
            : visible
              ? "No products here yet."
              : "Loading products…"}
        </p>
      )}
    </section>
  );
};
