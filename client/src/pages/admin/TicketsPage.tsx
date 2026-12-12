import { useEffect } from "react";
import { Link } from "react-router";
import { useAdminStore, type TicketFilter } from "../../store/adminStore";
import { formatDateTime, truncate } from "../../utils/format";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { TicketStatusButton } from "../../components/admin/TicketStatusButton";
import { AdminPageHeader } from "../../components/admin/AdminPageHeader";

const FILTERS: { value: TicketFilter; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "all", label: "All" },
];

export const TicketsPage = () => {
  const tickets = useAdminStore((s) => s.tickets);
  const ticketFilter = useAdminStore((s) => s.ticketFilter);
  const loadTickets = useAdminStore((s) => s.loadTickets);
  const setTicketFilter = useAdminStore((s) => s.setTicketFilter);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  return (
    <section>
      <AdminPageHeader
        title="Tickets"
        description="Conversations the agent handed to a human. Mark them resolved once someone has followed up."
        actions={
          <div className="flex gap-1 self-start rounded-full bg-white p-1 ring-1 ring-slate-200">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => void setTicketFilter(f.value)}
                className={
                  "rounded-full px-4 py-1.5 text-sm font-medium " +
                  (ticketFilter === f.value
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-50")
                }
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Customer asked</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tickets.map((t) => (
              <tr key={t.id} className="align-top hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3">
                  <Link
                    to={`/admin/conversations/${t.conversationId}`}
                    className="font-medium text-indigo-700 hover:underline"
                  >
                    {formatDateTime(t.createdAt)}
                  </Link>
                </td>
                <td className="px-4 py-3">{t.reason}</td>
                <td className="px-4 py-3 text-slate-600">
                  {t.firstCustomerMessage ? truncate(t.firstCustomerMessage, 60) : "—"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={t.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <TicketStatusButton ticketId={t.id} status={t.status} />
                </td>
              </tr>
            ))}
            {tickets.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No {ticketFilter === "all" ? "" : `${ticketFilter} `}tickets.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
