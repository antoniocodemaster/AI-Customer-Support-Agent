import { useEffect } from "react";
import { Link } from "react-router";
import { ChatWindow } from "../../components/chat/ChatWindow";
import { useChatStore } from "../../store/chatStore";

// Full-page chat at /chat: a large view of the same chat the storefront widget shows.
export const ChatPage = () => {
  const restore = useChatStore((s) => s.restore);

  useEffect(() => {
    void restore();
  }, [restore]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-100 p-4">
      <div className="h-[min(720px,100vh)] w-full max-w-2xl overflow-hidden rounded-2xl shadow-lg ring-1 ring-slate-200">
        <ChatWindow />
      </div>
      <div className="flex gap-4 text-xs text-slate-500">
        <Link to="/" className="hover:text-slate-800">
          ← Acme Gadgets store
        </Link>
        <Link to="/admin" className="hover:text-slate-800">
          Company admin panel →
        </Link>
      </div>
    </main>
  );
};
