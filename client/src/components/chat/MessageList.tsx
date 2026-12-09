import { useEffect, useRef } from "react";
import { useChatStore, type DisplayMessage } from "../../store/chatStore";
import { MarkdownMessage } from "../shared/MarkdownMessage";

// Fixed text shown as the first bubble of every chat: instant and free, unlike a model call.
// It lives only in the UI. It is never sent to the server or saved, so the model and the
// admin transcripts don't see it (the system prompt already tells the model who it is).
const GREETING: DisplayMessage = {
  id: "greeting",
  role: "assistant",
  content: [
    "Hi! I'm the **Acme Gadgets AI assistant**. I can help you with:",
    "",
    "- **Orders**: where your order is (try `ORD-1001`)",
    "- **Shipping**: delivery times and costs",
    "- **Returns**: what you can send back and how",
    "- **Warranty**: what's covered",
    "",
    "If I can't solve it, I can pass you to a person on our team. How can I help?",
  ].join("\n"),
  createdAt: "",
};

export const MessageList = () => {
  const messages = useChatStore((s) => s.messages);
  const isSending = useChatStore((s) => s.isSending);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isSending]);

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-4">
      {[GREETING, ...messages].map((m) => (
        <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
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
              <div className="mt-2 text-xs text-slate-400">Tools: {m.toolsUsed.join(", ")}</div>
            )}
            {m.ticketId && (
              <div className="mt-1 text-xs font-medium text-amber-600">Ticket: {m.ticketId}</div>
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
