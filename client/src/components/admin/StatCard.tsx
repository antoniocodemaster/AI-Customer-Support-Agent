import { Link } from "react-router";

type StatCardProps = { label: string; value?: number; to: string };

export const StatCard = ({ label, value, to }: StatCardProps) => {
  return (
    <Link
      to={to}
      className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 hover:ring-indigo-300"
    >
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value ?? "–"}</p>
    </Link>
  );
};
