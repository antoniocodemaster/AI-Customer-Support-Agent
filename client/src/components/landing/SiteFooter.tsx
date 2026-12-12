import { Link } from "react-router";
import { StoreLogo } from "../shared/StoreLogo";
import { useChatStore } from "../../store/chatStore";
import {
  CATEGORY_LABELS,
  useStorefrontStore,
  type ProductCategory,
} from "../../store/storefrontStore";

const CATEGORIES: ProductCategory[] = ["audio", "wearables", "accessories"];

const linkClass = "text-white hover:text-indigo-300";

// Every link does something real: filters the grid, scrolls to a section, or opens the chat.
export const SiteFooter = () => {
  const openWidget = useChatStore((s) => s.openWidget);
  const setCategory = useStorefrontStore((s) => s.setCategory);

  return (
    <footer className="bg-slate-950 pt-16 pb-24 text-sm text-slate-300">
      <div className="page-container">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <StoreLogo tone="dark" />
            <p className="mt-4 max-w-xs">
              Everyday tech that just works. Shipping to the US and Canada.
            </p>
            <p className="mt-4">
              Human support: Mon–Fri, 9 a.m.–6 p.m. ET.
              <br />
              Our assistant answers any time.
            </p>
          </div>

          <nav aria-label="Shop">
            <h3 className="font-semibold text-slate-400">Shop</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <a href="#products" onClick={() => setCategory("all")} className={linkClass}>
                  All products
                </a>
              </li>
              {CATEGORIES.map((c) => (
                <li key={c}>
                  <a href="#products" onClick={() => setCategory(c)} className={linkClass}>
                    {CATEGORY_LABELS[c]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Help">
            <h3 className="font-semibold text-slate-400">Help</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <button onClick={openWidget} className={linkClass}>
                  Track an order
                </button>
              </li>
              <li>
                <a href="#policies" className={linkClass}>
                  Shipping & returns
                </a>
              </li>
              <li>
                <a href="#faq" className={linkClass}>
                  FAQ
                </a>
              </li>
              <li>
                <button onClick={openWidget} className={linkClass}>
                  Contact support
                </button>
              </li>
            </ul>
          </nav>

          <nav aria-label="About this demo">
            <h3 className="font-semibold text-slate-400">About this demo</h3>
            <ul className="mt-4 space-y-3">
              <li>
                <Link to="/chat" className={linkClass}>
                  Full-page chat
                </Link>
              </li>
              <li>
                <Link to="/admin" className={linkClass}>
                  Admin panel
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/antoniocodemaster/ai-customer-support-agent"
                  target="_blank"
                  rel="noreferrer"
                  className={linkClass}
                >
                  Source code
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <p className="mt-12 border-t border-slate-800 pt-6 text-slate-400">
          © Acme Gadgets, a fictional store. Nothing here is for sale.
        </p>
      </div>
    </footer>
  );
};
