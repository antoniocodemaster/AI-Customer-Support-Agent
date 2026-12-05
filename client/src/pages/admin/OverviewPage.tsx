import { useEffect } from "react";
import { useAdminStore } from "../../store/adminStore";
import { StatCard } from "../../components/admin/StatCard";

export const OverviewPage = () => {
  const stats = useAdminStore((s) => s.stats);
  const loadStats = useAdminStore((s) => s.loadStats);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold">Overview</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open tickets" value={stats?.openTickets} to="/admin/tickets" />
        <StatCard label="Conversations" value={stats?.conversations} to="/admin/conversations" />
        <StatCard label="Messages" value={stats?.messages} to="/admin/conversations" />
        <StatCard label="Orders" value={stats?.orders} to="/admin/orders" />
      </div>
    </section>
  );
};
