import { Link } from "react-router";
import { useEffect } from "react";
import { useChatStore } from "../../store/chatStore";

type MobileMenuProps = {
  isOpen: boolean;
  onClose: () => void;
};

const LINKS = [
  { href: "#products", label: "Products" },
  { href: "#policies", label: "Shipping & returns" },
  { href: "#faq", label: "FAQ" },
];

// Slide-in navigation for small screens, from the right, where its button is. It stays mounted
// so it can animate both in and out; while closed it is `inert`, so its links can't be focused
// or read by screen readers.
// Rendered outside <header>: the header's backdrop-blur would otherwise become the
// containing block of this `fixed` element and squeeze it into the header's height.
export const MobileMenu = ({ isOpen, onClose }: MobileMenuProps) => {
  const openWidget = useChatStore((s) => s.openWidget);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  const openChat = () => {
    onClose();
    openWidget();
  };

  return (
    <div className="sm:hidden" inert={!isOpen}>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={
          "fixed inset-0 z-[60] bg-slate-900/40 transition-opacity duration-300 motion-reduce:transition-none " +
          (isOpen ? "opacity-100" : "pointer-events-none opacity-0")
        }
      />
      <nav
        id="mobile-menu"
        aria-label="Main"
        className={
          "fixed inset-y-0 right-0 z-[60] flex w-72 max-w-[80vw] flex-col bg-white shadow-xl transition duration-300 ease-out motion-reduce:transition-none " +
          (isOpen ? "translate-x-0 opacity-100" : "translate-x-full opacity-0")
        }
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <span className="text-lg font-semibold tracking-tight text-slate-900">Menu</span>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
              <path d="M4.3 4.3a1 1 0 0 1 1.4 0L10 8.6l4.3-4.3a1 1 0 1 1 1.4 1.4L11.4 10l4.3 4.3a1 1 0 0 1-1.4 1.4L10 11.4l-4.3 4.3a1 1 0 0 1-1.4-1.4L8.6 10 4.3 5.7a1 1 0 0 1 0-1.4Z" />
            </svg>
          </button>
        </div>
        <ul className="flex flex-col gap-1 p-4">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                onClick={onClose}
                className="block rounded-lg px-3 py-3 text-base font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
              >
                {link.label}
              </a>
            </li>
          ))}
          <li>
            <button
              onClick={openChat}
              className="block w-full rounded-lg px-3 py-3 text-left text-base font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              Ask our assistant
            </button>
          </li>
          <li>
            <Link
              to="/admin"
              onClick={onClose}
              className="block rounded-lg px-3 py-3 text-base font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              Store admin
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
};
