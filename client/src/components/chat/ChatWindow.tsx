import { useChatStore } from "../../store/chatStore";
import { MessageInput } from "./MessageInput";
import { MessageList } from "./MessageList";

export const ChatWindow = () => {
  const error = useChatStore((s) => s.error);
  const reset = useChatStore((s) => s.reset);

  return (
    <div className="flex h-[min(720px,100vh)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-lg ring-1 ring-slate-200">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <div>
          <h1 className="text-base font-semibold text-slate-900">
            Acme Gadgets Support
          </h1>
          <p className="text-xs text-slate-500">AI assistant · runs locally</p>
        </div>
        <button
          onClick={reset}
          className="text-xs text-slate-500 hover:text-slate-800"
        >
          New chat
        </button>
      </header>
      <MessageList />
      {error && (
        <div className="bg-red-50 px-4 py-2 text-xs text-red-700">{error}</div>
      )}
      <MessageInput />
    </div>
  );
};
