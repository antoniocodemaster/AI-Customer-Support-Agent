import { useEffect } from "react";
import { Link } from "react-router";
import { useAdminStore } from "../../store/adminStore";
import { formatDateTime, truncate } from "../../utils/format";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { AdminPageHeader } from "../../components/admin/AdminPageHeader";

export const ConversationsPage = () => {
  const conversations = useAdminStore((s) => s.conversations);
  const loadConversations = useAdminStore((s) => s.loadConversations);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  return (
    <section>
      <AdminPageHeader
        title="Conversations"
        description="Every chat customers have had with the support agent. Open one to read the transcript."
      />
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Started</th>
              <th className="px-4 py-3">Messages</th>
              <th className="px-4 py-3">Last message</th>
              <th className="px-4 py-3">Tickets</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {conversations.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3">
                  <Link
                    to={`/admin/conversations/${c.id}`}
                    className="font-medium text-indigo-700 hover:underline"
                  >
                    {formatDateTime(c.createdAt)}
                  </Link>
                </td>
                <td className="px-4 py-3 tabular-nums">{c.messageCount}</td>
                <td className="px-4 py-3 text-slate-600">
                  {c.lastMessage ? (
                    <>
                      <span className="font-medium text-slate-500">
                        {c.lastMessage.role === "user" ? "Customer: " : "Agent: "}
                      </span>
                      {truncate(c.lastMessage.content)}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3">{c.openTickets > 0 && <StatusBadge status="open" />}</td>
              </tr>
            ))}
            {conversations.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No conversations yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
