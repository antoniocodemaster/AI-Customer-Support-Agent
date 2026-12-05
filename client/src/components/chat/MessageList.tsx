import { useEffect, useRef } from "react";
import { useChatStore } from "../../store/chatStore";
import { MarkdownMessage } from "../shared/MarkdownMessage";

export const MessageList = () => {
  const messages = useChatStore((s) => s.messages);
  const isSending = useChatStore((s) => s.isSending);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isSending]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-slate-500">
        Ask about shipping, returns, or an order (try ORD-1001).
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-4">
      {messages.map((m) => (
        <div
          key={m.id}
          className={
            m.role === "user" ? "flex justify-end" : "flex justify-start"
          }
        >
          <div
            className={
              "max-w-[80%] rounded-2xl px-4 py-2 text-sm " +
              (m.role === "user"
                ? "whitespace-pre-wrap bg-indigo-600 text-white"
                : "bg-white text-slate-800 shadow-sm ring-1 ring-slate-200")
            }
          >
            {m.role === "user" ? m.content : <MarkdownMessage content={m.content} />}
            {m.toolsUsed && m.toolsUsed.length > 0 && (
              <div className="mt-2 text-xs text-slate-400">
                Tools: {m.toolsUsed.join(", ")}
              </div>
            )}
            {m.ticketId && (
              <div className="mt-1 text-xs font-medium text-amber-600">
                Ticket: {m.ticketId}
              </div>
            )}
          </div>
        </div>
      ))}
      {isSending && (
        <div className="flex justify-start">
          <div className="rounded-2xl bg-white px-4 py-2 text-sm text-slate-400 shadow-sm ring-1 ring-slate-200">
            Thinking…
          </div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
};
