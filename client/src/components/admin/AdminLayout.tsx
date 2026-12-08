import { Link, NavLink, Outlet } from "react-router";
import { useAdminStore } from "../../store/adminStore";

const NAV = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/conversations", label: "Conversations", end: false },
  { to: "/admin/tickets", label: "Tickets", end: false },
  { to: "/admin/orders", label: "Orders", end: false },
];

export const AdminLayout = () => {
  const error = useAdminStore((s) => s.error);

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      <aside className="flex w-56 shrink-0 flex-col border-r border-slate-200 bg-white p-4">
        <div className="mb-6">
          <p className="text-sm font-semibold">Acme Gadgets</p>
          <p className="text-xs text-slate-500">Support admin</p>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                "rounded-lg px-3 py-2 text-sm " +
                (isActive
                  ? "bg-indigo-50 font-medium text-indigo-700"
                  : "text-slate-600 hover:bg-slate-50")
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="mt-auto text-xs text-slate-500 hover:text-slate-800">
          ← Customer chat
        </Link>
      </aside>
      <main className="min-w-0 flex-1 p-8">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>
        )}
        <Outlet />
      </main>
    </div>
  );
};
