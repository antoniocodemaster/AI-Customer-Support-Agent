import type { ReactNode } from "react";

type ProductCardProps = {
  name: string;
  price: number;
  emoji?: string;
  /** Drawn picture used instead of the emoji, when no emoji fits the product. */
  icon?: ReactNode;
  blurb: string;
};

export const ProductCard = ({ name, price, emoji, icon, blurb }: ProductCardProps) => {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition hover:shadow-lg">
      <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 text-6xl transition group-hover:bg-indigo-50">
        {icon ?? (
          <span role="img" aria-label={name}>
            {emoji}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-semibold text-slate-900">{name}</h3>
        <p className="mt-1 flex-1 text-sm text-slate-500">{blurb}</p>
        <p className="mt-4 text-lg font-semibold text-slate-900">${price.toFixed(2)}</p>
      </div>
    </article>
  );
};
