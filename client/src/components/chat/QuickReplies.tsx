import { useChatStore } from "../../store/chatStore";

// Starter questions under the greeting, shown only until the first message. Each one is
// something the agent can really answer: ORD-1001 is in server/prisma/seed.ts, the rest
// come from server/knowledge/, and the last one opens a ticket.
const REPLIES = [
  { label: "Track order ORD-1001", question: "Where is my order ORD-1001?" },
  { label: "Return policy", question: "What's your return policy?" },
  { label: "Shipping to Canada", question: "Do you ship to Canada, and how long does it take?" },
  { label: "Talk to a person", question: "I want to talk to a person." },
];

export const QuickReplies = () => {
  const send = useChatStore((s) => s.send);
  const isSending = useChatStore((s) => s.isSending);

  return (
    <div className="flex flex-wrap gap-2 pl-9" role="group" aria-label="Suggested questions">
      {REPLIES.map((r) => (
        <button
          key={r.label}
          type="button"
          disabled={isSending}
          onClick={() => void send(r.question)}
          className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50 hover:ring-indigo-300 disabled:opacity-50 motion-reduce:transition-none"
        >
          {r.label}
        </button>
      ))}
    </div>
  );
};
