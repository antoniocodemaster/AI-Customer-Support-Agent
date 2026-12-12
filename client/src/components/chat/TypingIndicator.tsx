import { AgentAvatar } from "./AgentAvatar";

const DOT_DELAYS = ["[animation-delay:-0.3s]", "[animation-delay:-0.15s]", ""];

// Shown while the agent works on a reply. Local models can take several seconds,
// so a visible "working on it" signal makes the wait feel shorter.
export const TypingIndicator = () => {
  return (
    <div className="flex items-end gap-2" role="status" aria-label="The assistant is typing">
      <AgentAvatar />
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
        {DOT_DELAYS.map((delay, i) => (
          <span
            key={i}
            className={`h-2 w-2 animate-bounce rounded-full bg-slate-400 motion-reduce:animate-none ${delay}`}
          />
        ))}
      </div>
    </div>
  );
};
