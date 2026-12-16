import type { Product } from "../../api/products";
import { formatCurrency } from "../../utils/format";

type ProductCardProps = { product: Product };

export const ProductCard = ({ product }: ProductCardProps) => {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition hover:shadow-lg motion-reduce:transition-none">
      <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 transition group-hover:bg-indigo-50 motion-reduce:transition-none">
        <div className="transition duration-300 group-hover:scale-105 motion-reduce:transition-none">
          <img src={product.imageUrl} alt={product.name} className="h-28 w-28 object-contain" />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-semibold text-slate-900">{product.name}</h3>
        <p className="mt-1 flex-1 text-sm text-slate-500">{product.description}</p>
        <p className="mt-4 text-lg font-semibold text-slate-900">{formatCurrency(product.price)}</p>
      </div>
    </article>
  );
};
