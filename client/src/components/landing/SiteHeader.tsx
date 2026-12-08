import { useCallback, useState } from "react";
import { useChatStore } from "../../store/chatStore";
import { MobileMenu } from "./MobileMenu";

export const SiteHeader = () => {
  const openWidget = useChatStore((s) => s.openWidget);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Stable reference, so MobileMenu's Escape/scroll-lock effect doesn't re-run on every render.
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="flex items-center justify-between px-6 lg:px-12 2xl:px-20 py-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
              className="-ml-2 rounded-md p-2 text-slate-700 hover:bg-slate-100 sm:hidden"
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
            <a href="#top" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
                A
              </span>
              <span className="text-lg font-semibold tracking-tight text-slate-900">
                Acme Gadgets
              </span>
            </a>
          </div>
          <nav className="flex items-center gap-6 text-sm text-slate-600">
            <a href="#products" className="hidden hover:text-slate-900 sm:inline">
              Products
            </a>
            <a href="#policies" className="hidden hover:text-slate-900 sm:inline">
              Shipping & returns
            </a>
            <button
              onClick={openWidget}
              className="rounded-full bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700"
            >
              Help
            </button>
          </nav>
        </div>
      </header>
      <MobileMenu isOpen={isMenuOpen} onClose={closeMenu} />
    </>
  );
};
