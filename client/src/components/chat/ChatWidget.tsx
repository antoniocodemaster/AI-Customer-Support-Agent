import { useEffect } from "react";
import { useChatStore } from "../../store/chatStore";
import { ChatWindow } from "./ChatWindow";

const AUTO_OPEN_DELAY_MS = 5000;
// Tailwind's `sm` breakpoint. Below it the widget is full screen, so it never opens by itself there.
const AUTO_OPEN_MEDIA_QUERY = "(min-width: 640px)";

// Floating support widget: a launcher bubble in the corner that opens the chat panel.
// Full screen on phones, a 380px panel above the bubble from the `sm` breakpoint up.
export const ChatWidget = () => {
  const isOpen = useChatStore((s) => s.isWidgetOpen);
  const openWidget = useChatStore((s) => s.openWidget);
  const closeWidget = useChatStore((s) => s.closeWidget);
  const restore = useChatStore((s) => s.restore);
  const hasSeenWidget = useChatStore((s) => s.hasSeenWidget);

  useEffect(() => {
    void restore();
  }, [restore]);

  // Open by itself after 5 seconds of the page being visible, once per browser.
  // The countdown pauses while the tab is in the background, so nobody "sees" a pop-up in a hidden tab.
  useEffect(() => {
    if (hasSeenWidget) return;
    let timer: number | undefined;

    const fire = () => {
      if (!window.matchMedia(AUTO_OPEN_MEDIA_QUERY).matches) return;
      useChatStore.getState().autoOpenWidget();
    };
    const onVisibilityChange = () => {
      window.clearTimeout(timer);
      timer = document.hidden ? undefined : window.setTimeout(fire, AUTO_OPEN_DELAY_MS);
    };

    onVisibilityChange();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [hasSeenWidget]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeWidget();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeWidget]);

  return (
    <>
      {isOpen && (
        <div
          role="dialog"
          aria-label="Acme Gadgets support chat"
          className="fixed inset-0 z-50 sm:inset-auto sm:right-6 sm:bottom-24 sm:h-[min(600px,calc(100vh-8rem))] sm:w-[380px] sm:overflow-hidden sm:rounded-2xl sm:shadow-2xl sm:ring-1 sm:ring-slate-200"
        >
          <ChatWindow onClose={closeWidget} />
        </div>
      )}
      <button
        onClick={isOpen ? closeWidget : openWidget}
        aria-label={isOpen ? "Close support chat" : "Open support chat"}
        className={
          "fixed right-6 bottom-6 z-50 h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition hover:scale-105 hover:bg-indigo-700 " +
          (isOpen ? "hidden sm:flex" : "flex")
        }
      >
        {isOpen ? (
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-6 w-6" aria-hidden="true">
            <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6" aria-hidden="true">
            <path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2Z" />
          </svg>
        )}
      </button>
    </>
  );
};
