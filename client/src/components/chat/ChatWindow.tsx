import { useEffect } from "react";
import { useChatStore } from "../../store/chatStore";
import { MarkdownMessage } from "../shared/MarkdownMessage";
import { NewChatIcon } from "../../icons/NewChatIcon";
import { AgentAvatar } from "./AgentAvatar";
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
      <header className="flex items-center justify-between gap-3 bg-slate-950 px-4 py-3 text-white">
        <div className="flex items-center gap-3">
          <AgentAvatar size="md" online />
          <div>
            <h1 className="text-sm font-semibold">Acme Gadgets Support</h1>
            <p className="text-xs text-slate-400">
              AI assistant
              {llmProvider === null && " · runs locally"}
              {llmProvider && ` · powered by ${llmProvider}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={reset}
            aria-label="Start a new chat"
            title="New chat"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <NewChatIcon className="h-5 w-5" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close chat"
              title="Close"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                <path d="M4.3 4.3a1 1 0 0 1 1.4 0L10 8.6l4.3-4.3a1 1 0 1 1 1.4 1.4L11.4 10l4.3 4.3a1 1 0 0 1-1.4 1.4L10 11.4l-4.3 4.3a1 1 0 0 1-1.4-1.4L8.6 10 4.3 5.7a1 1 0 0 1 0-1.4Z" />
              </svg>
            </button>
          )}
        </div>
      </header>
      <MessageList />
      {error && (
        <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
          <MarkdownMessage content={error} />
        </div>
      )}
      <MessageInput />
      {/* The admin panel is public (read-only), so visitors' chats can be read there. */}
      <p className="bg-white px-4 pb-2 text-center text-[11px] text-slate-400">
        Demo: chats are visible in the public admin panel. Please don't share personal details.
      </p>
    </div>
  );
};
