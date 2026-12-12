import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { useAdminStore } from "../../store/adminStore";
import { formatDateTime } from "../../utils/format";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { TicketStatusButton } from "../../components/admin/TicketStatusButton";
import { MarkdownMessage } from "../../components/shared/MarkdownMessage";
import { ArrowLeftIcon } from "../../icons/ArrowLeftIcon";

export const ConversationDetailPage = () => {
  const { id } = useParams();
  const conversation = useAdminStore((s) => s.conversation);
  const loadConversation = useAdminStore((s) => s.loadConversation);

  useEffect(() => {
    if (id) void loadConversation(id);
  }, [id, loadConversation]);

  return (
    <section className="max-w-3xl">
      <Link
        to="/admin/conversations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Conversations
      </Link>

      {conversation && conversation.id === id && (
        <>
          <h1 className="mt-3 mb-1 text-2xl font-bold tracking-tight">Conversation</h1>
          <p className="mb-6 text-sm text-slate-500">
            Started {formatDateTime(conversation.createdAt)} · {conversation.messages.length}{" "}
            messages · <span className="font-mono">{conversation.id}</span>
          </p>

          {conversation.tickets.length > 0 && (
            <div className="mb-6 space-y-2">
              {conversation.tickets.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-4 rounded-xl bg-amber-50 px-4 py-3 ring-1 ring-amber-200"
                >
                  <div className="text-sm">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="font-medium">Escalated</span>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="text-slate-700">{t.reason}</p>
                  </div>
                  <TicketStatusButton ticketId={t.id} status={t.status} />
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            {conversation.messages.map((m) => (
              <div
                key={m.id}
                className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div
                  className={
                    "max-w-[80%] rounded-2xl px-4 py-2 text-sm " +
                    (m.role === "user"
                      ? "whitespace-pre-wrap bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-800")
                  }
                >
                  {m.role === "user" ? m.content : <MarkdownMessage content={m.content} />}
                  <div
                    className={
                      "mt-1 text-[11px] " +
                      (m.role === "user" ? "text-indigo-200" : "text-slate-400")
                    }
                  >
                    {m.role === "user" ? "Customer" : "Agent"} · {formatDateTime(m.createdAt)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
};
