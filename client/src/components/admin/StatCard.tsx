import type { ComponentType } from "react";
import { Link } from "react-router";

// Full class names (not built from the color name), so Tailwind finds them in the source.
const ACCENTS = {
  amber: "bg-amber-100 text-amber-700",
  indigo: "bg-indigo-100 text-indigo-700",
  violet: "bg-violet-100 text-violet-700",
  emerald: "bg-emerald-100 text-emerald-700",
};

type StatCardProps = {
  label: string;
  value?: number;
  to: string;
  Icon: ComponentType<{ className?: string }>;
  accent: keyof typeof ACCENTS;
};

export const StatCard = ({ label, value, to, Icon, accent }: StatCardProps) => {
  return (
    <Link
      to={to}
      className="group rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md hover:ring-indigo-300 motion-reduce:transition-none"
    >
      <div className="flex items-center justify-between">
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${ACCENTS[accent]}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span
          aria-hidden="true"
          className="text-sm font-medium text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600 motion-reduce:transition-none"
        >
          View →
        </span>
      </div>
      <p className="mt-4 text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">{value ?? "–"}</p>
    </Link>
  );
};
