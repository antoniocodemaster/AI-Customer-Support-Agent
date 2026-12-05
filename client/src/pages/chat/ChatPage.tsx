import { useEffect } from "react";
import { Link } from "react-router";
import { ChatWindow } from "../../components/chat/ChatWindow";
import { useChatStore } from "../../store/chatStore";

export const ChatPage = () => {
  const restore = useChatStore((s) => s.restore);

  useEffect(() => {
    void restore();
  }, [restore]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-100 p-4">
      <ChatWindow />
      <Link to="/admin" className="text-xs text-slate-500 hover:text-slate-800">
        Company admin panel →
      </Link>
    </main>
  );
};
