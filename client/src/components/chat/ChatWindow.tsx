import { useEffect } from "react";
import { useChatStore } from "../../store/chatStore";
import { MarkdownMessage } from "../shared/MarkdownMessage";
import { MessageInput } from "./MessageInput";
import { MessageList } from "./MessageList";

type ChatWindowProps = {
  /** When given, the header shows a close button (used by the floating widget). */
  onClose?: () => void;
};

// Fills its parent: the page or widget that renders it decides the size.
export const ChatWindow = ({ onClose }: ChatWindowProps) => {
  const error = useChatStore((s) => s.error);
  const reset = useChatStore((s) => s.reset);
  const loadSettings = useChatStore((s) => s.loadSettings);
  const llmProvider = useChatStore((s) => s.llmProvider);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <div>
          <h1 className="text-base font-semibold text-slate-900">Acme Gadgets Support</h1>
          <p className="text-xs text-slate-500">
            AI assistant
            {llmProvider === null && " · runs locally"}
            {llmProvider && ` · powered by ${llmProvider}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={reset} className="text-xs text-slate-500 hover:text-slate-800">
            New chat
          </button>
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close chat"
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                <path d="M4.3 4.3a1 1 0 0 1 1.4 0L10 8.6l4.3-4.3a1 1 0 1 1 1.4 1.4L11.4 10l4.3 4.3a1 1 0 0 1-1.4 1.4L10 11.4l-4.3 4.3a1 1 0 0 1-1.4-1.4L8.6 10 4.3 5.7a1 1 0 0 1 0-1.4Z" />
              </svg>
            </button>
          )}
        </div>
      </header>
      <MessageList />
      {error && (
        <div className="bg-red-50 px-4 py-2 text-xs text-red-700">
          <MarkdownMessage content={error} />
        </div>
      )}
      <MessageInput />
    </div>
  );
};
