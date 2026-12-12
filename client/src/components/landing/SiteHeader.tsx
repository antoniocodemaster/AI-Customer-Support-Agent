import { Link } from "react-router";
import { useCallback, useState } from "react";
import { useChatStore } from "../../store/chatStore";
import { StoreLogo } from "../shared/StoreLogo";
import { MobileMenu } from "./MobileMenu";

export const SiteHeader = () => {
  const openWidget = useChatStore((s) => s.openWidget);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Stable reference, so MobileMenu's Escape/scroll-lock effect doesn't re-run on every render.
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-[0_2px_8px_rgba(33,33,33,0.18)]">
        <div className="page-container flex items-center justify-between py-4">
          <a href="#top" aria-label="Acme Gadgets home">
            <StoreLogo />
          </a>
          {/* Desktop navigation. On phones it moves into MobileMenu, opened from the right. */}
          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-800 sm:flex">
            <a href="#products" className="hover:text-indigo-600">
              Products
            </a>
            <a href="#policies" className="hover:text-indigo-600">
              Shipping & returns
            </a>
            <a href="#faq" className="hover:text-indigo-600">
              FAQ
            </a>
            <button onClick={openWidget} className="hover:text-indigo-600">
              Help
            </button>
            <Link
              to="/admin"
              className="rounded-full bg-indigo-600 px-4 py-2 text-white shadow-sm hover:bg-indigo-700"
            >
              Store admin
            </Link>
          </nav>
          <button
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            className="-mr-2 rounded-md p-2 text-slate-700 hover:bg-slate-100 sm:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-6 w-6"
              aria-hidden="true"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </header>
      <MobileMenu isOpen={isMenuOpen} onClose={closeMenu} />
    </>
  );
};
