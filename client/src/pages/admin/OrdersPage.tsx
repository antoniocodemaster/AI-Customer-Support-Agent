import { useEffect } from "react";
import { useAdminStore } from "../../store/adminStore";
import { formatCurrency, formatDateTime } from "../../utils/format";
import { StatusBadge } from "../../components/admin/StatusBadge";

export const OrdersPage = () => {
  const orders = useAdminStore((s) => s.orders);
  const loadOrders = useAdminStore((s) => s.loadOrders);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold">Orders</h1>
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Tracking</th>
              <th className="px-4 py-3">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o.id} className="align-top hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3 font-mono">{o.id}</td>
                <td className="px-4 py-3">{o.customerEmail}</td>
                <td className="px-4 py-3 text-slate-600">
                  {o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(o.total)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {o.carrier ? `${o.carrier} · ${o.trackingCode ?? ""}` : "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                  {formatDateTime(o.updatedAt)}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No orders. Run the seed script to add sample orders.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
