import type { TicketStatus } from "../../api/admin";
import { useAdminStore } from "../../store/adminStore";
import { useAuthStore } from "../../store/authStore";

type TicketStatusButtonProps = { ticketId: string; status: TicketStatus };

export const TicketStatusButton = ({ ticketId, status }: TicketStatusButtonProps) => {
  const setTicketStatus = useAdminStore((s) => s.setTicketStatus);
  const isLoading = useAdminStore((s) => s.isLoading);
  const requireAuth = useAuthStore((s) => s.requireAuth);
  const next: TicketStatus = status === "open" ? "resolved" : "open";

  return (
    <button
      type="button"
      disabled={isLoading}
      // Logged out: opens the login dialog, then changes the status once the visitor is in.
      onClick={() => void requireAuth(() => setTicketStatus(ticketId, next))}
      className={
        "rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap disabled:opacity-50 " +
        (next === "resolved"
          ? "bg-emerald-600 text-white hover:bg-emerald-700"
          : "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50")
      }
    >
      {next === "resolved" ? "Mark resolved" : "Reopen"}
    </button>
  );
};
