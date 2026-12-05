import { useState, type FormEvent } from "react";
import { useChatStore } from "../../store/chatStore";

export const MessageInput = () => {
  const [text, setText] = useState("");
  const send = useChatStore((s) => s.send);
  const isSending = useChatStore((s) => s.isSending);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || isSending) return;
    setText("");
    void send(value);
  };

  return (
    <form
      onSubmit={onSubmit}
      className="flex gap-2 border-t border-slate-200 bg-white p-3"
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type your question…"
        className="flex-1 rounded-xl border border-slate-300 px-4 py-2 text-sm outline-none focus:border-indigo-500"
        autoFocus
      />
      <button
        type="submit"
        disabled={isSending || !text.trim()}
        className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        Send
      </button>
    </form>
  );
};
