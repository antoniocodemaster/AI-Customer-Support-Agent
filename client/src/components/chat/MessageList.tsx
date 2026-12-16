import { useEffect, useRef } from "react";
import { useChatStore, type DisplayMessage } from "../../store/chatStore";
import { MarkdownMessage } from "../shared/MarkdownMessage";
import { AgentAvatar } from "./AgentAvatar";
import { QuickReplies } from "./QuickReplies";
import { ToolChips } from "./ToolChips";
import { TypingIndicator } from "./TypingIndicator";

// Fixed text shown as the first bubble of every chat: instant and free, unlike a model call.
// It lives only in the UI. It is never sent to the server or saved, so the model and the
// admin transcripts don't see it (the system prompt already tells the model who it is).
const GREETING: DisplayMessage = {
  id: "greeting",
  role: "assistant",
  content: [
    "Hi! I'm the **Acme Gadgets AI assistant**.",
    "",
    "I can help you find a product, track your order (try `ORD-1001`) and answer questions about shipping, returns and warranty. If I can't solve it, I'll pass you to a person on our team.",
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
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      {[GREETING, ...messages].map((m) =>
        m.role === "user" ? (
          <div key={m.id} className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl rounded-br-md bg-indigo-600 px-4 py-2 text-sm whitespace-pre-wrap text-white shadow-sm">
              {m.content}
            </div>
          </div>
        ) : (
          <div key={m.id} className="flex items-end gap-2">
            <AgentAvatar />
            <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-white px-4 py-2 text-sm text-slate-800 shadow-sm ring-1 ring-slate-200">
              <MarkdownMessage content={m.content} />
              {((m.toolsUsed && m.toolsUsed.length > 0) || m.ticketId) && (
                <ToolChips tools={m.toolsUsed ?? []} ticketId={m.ticketId} />
              )}
            </div>
          </div>
        ),
      )}
      {/* Starter questions until the visitor sends their first message */}
      {messages.length === 0 && !isSending && <QuickReplies />}
      {isSending && <TypingIndicator />}
      <div ref={bottomRef} />
    </div>
  );
};
