type AgentAvatarProps = {
  /** "sm" next to message bubbles, "md" in the chat header. */
  size?: "sm" | "md";
  /** Shows a green "online" dot on the corner (header only). */
  online?: boolean;
};

// The assistant's face in the chat: the store's AG badge, as a circle.
export const AgentAvatar = ({ size = "sm", online = false }: AgentAvatarProps) => {
  return (
    <span className="relative inline-flex shrink-0" aria-hidden="true">
      <span
        className={
          "flex items-center justify-center rounded-full bg-indigo-600 font-bold tracking-tight text-white " +
          (size === "md" ? "h-10 w-10 text-sm" : "h-7 w-7 text-[10px]")
        }
      >
        AG
      </span>
      {online && (
        <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-slate-950" />
      )}
    </span>
  );
};
