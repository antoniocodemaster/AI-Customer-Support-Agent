import { Link } from "react-router";

export const DemoBanner = () => {
  return (
    <div className="bg-slate-900 px-4 py-2 text-center text-xs text-slate-300">
      Demo store for an AI support agent: nothing here is for sale.{" "}
      <Link to="/admin" className="font-medium text-white underline-offset-2 hover:underline">
        Open the admin panel →
      </Link>
    </div>
  );
};
