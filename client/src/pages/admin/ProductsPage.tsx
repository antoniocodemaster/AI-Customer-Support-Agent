import { useEffect } from "react";
import { AdminPageHeader } from "../../components/admin/AdminPageHeader";
import { useAdminStore } from "../../store/adminStore";
import { formatCurrency } from "../../utils/format";
import { CATEGORY_LABELS } from "../../utils/productCategories";

export const ProductsPage = () => {
  const products = useAdminStore((s) => s.products);
  const isLoading = useAdminStore((s) => s.isLoading);
  const error = useAdminStore((s) => s.error);
  const loadProducts = useAdminStore((s) => s.loadProducts);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  return (
    <section>
      <AdminPageHeader
        title="Products"
        description="What the store sells. The store page shows this same list, straight from the database."
      />
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                      <img src={p.imageUrl} alt={p.name} className="h-12 w-12 object-contain" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">{p.id}</p>
                    </div>
                  </div>
                </td>
                <td className="min-w-48 px-4 py-3 text-slate-600">{p.description}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-100">
                    {CATEGORY_LABELS[p.category]}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">
                  {formatCurrency(p.price)}
                </td>
              </tr>
            ))}
            {products.length === 0 && !isLoading && !error && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No products. Run the seed script to add the store's products.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
