import { useEffect } from "react";
import { ChatWindow } from "./components/ChatWindow";
import { useChatStore } from "./store/chatStore";

export default function App() {
  const restore = useChatStore((s) => s.restore);

  useEffect(() => {
    void restore();
  }, [restore]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <ChatWindow />
    </main>
  );
}
