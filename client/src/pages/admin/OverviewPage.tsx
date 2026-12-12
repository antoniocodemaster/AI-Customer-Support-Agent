import { useEffect } from "react";
import { useAdminStore } from "../../store/adminStore";
import { StatCard } from "../../components/admin/StatCard";
import { AdminPageHeader } from "../../components/admin/AdminPageHeader";
import { BoxIcon } from "../../icons/BoxIcon";
import { ChatBubbleIcon } from "../../icons/ChatBubbleIcon";
import { MessagesIcon } from "../../icons/MessagesIcon";
import { TicketIcon } from "../../icons/TicketIcon";

export const OverviewPage = () => {
  const stats = useAdminStore((s) => s.stats);
  const loadStats = useAdminStore((s) => s.loadStats);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  return (
    <section>
      <AdminPageHeader
        title="Overview"
        description="A snapshot of the support agent's activity. Click a card to see the details."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open tickets"
          value={stats?.openTickets}
          to="/admin/tickets"
          Icon={TicketIcon}
          accent="amber"
        />
        <StatCard
          label="Conversations"
          value={stats?.conversations}
          to="/admin/conversations"
          Icon={ChatBubbleIcon}
          accent="indigo"
        />
        <StatCard
          label="Messages"
          value={stats?.messages}
          to="/admin/conversations"
          Icon={MessagesIcon}
          accent="violet"
        />
        <StatCard
          label="Orders"
          value={stats?.orders}
          to="/admin/orders"
          Icon={BoxIcon}
          accent="emerald"
        />
      </div>
    </section>
  );
};
