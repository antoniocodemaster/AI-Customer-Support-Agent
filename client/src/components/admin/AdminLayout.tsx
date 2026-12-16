import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useAdminStore } from "../../store/adminStore";
import { useAuthStore } from "../../store/authStore";
import { AccountBar } from "./AccountBar";
import { AuthModal } from "./AuthModal";
import { StoreLogo } from "../shared/StoreLogo";
import { ArrowLeftIcon } from "../../icons/ArrowLeftIcon";
import { BookIcon } from "../../icons/BookIcon";
import { BoxIcon } from "../../icons/BoxIcon";
import { ChatBubbleIcon } from "../../icons/ChatBubbleIcon";
import { GridIcon } from "../../icons/GridIcon";
import { TagIcon } from "../../icons/TagIcon";
import { TicketIcon } from "../../icons/TicketIcon";

const NAV = [
  { to: "/admin", label: "Overview", end: true, Icon: GridIcon },
  { to: "/admin/conversations", label: "Conversations", end: false, Icon: ChatBubbleIcon },
  { to: "/admin/tickets", label: "Tickets", end: false, Icon: TicketIcon },
  { to: "/admin/orders", label: "Orders", end: false, Icon: BoxIcon },
  { to: "/admin/products", label: "Products", end: false, Icon: TagIcon },
  { to: "/admin/knowledge", label: "Knowledge", end: false, Icon: BookIcon },
];

// Dark sidebar from the `md` breakpoint up, matching the store's dark hero and footer.
// Below it, the sidebar becomes a top bar and the nav a row of tabs that scrolls sideways.
export const AdminLayout = () => {
  const error = useAdminStore((s) => s.error);
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const loadUser = useAuthStore((s) => s.loadUser);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  // On phones the tabs scroll sideways: keep the current page's tab in view.
  // NavLink marks it with aria-current="page". No-op on desktop, where every tab already fits.
  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="bg-slate-950 text-slate-300 md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col">
        <div className="flex items-center justify-between px-5 py-4 md:block md:px-6 md:py-7">
          <Link to="/admin" aria-label="Support admin overview">
            <StoreLogo tone="dark" />
          </Link>
          <p className="mt-3 hidden text-xs font-semibold tracking-wide text-indigo-300 uppercase md:block">
            Support admin
          </p>
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-white md:hidden"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Back to store
          </Link>
        </div>

        <nav
          ref={navRef}
          aria-label="Admin"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:px-4 md:pb-0"
        >
          {NAV.map(({ to, label, end, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                "group flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition motion-reduce:transition-none " +
                (isActive
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:bg-white/5 hover:text-white")
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={
                      "h-5 w-5 " +
                      (isActive ? "text-indigo-300" : "text-slate-500 group-hover:text-slate-300")
                    }
                  />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto hidden p-4 md:block">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 ring-1 ring-white/10 hover:bg-white/5 hover:text-white"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Back to the store
          </Link>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-6 md:px-10 md:py-10">
        <AccountBar />
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        )}
        <Outlet />
      </main>
      <AuthModal />
    </div>
  );
};
