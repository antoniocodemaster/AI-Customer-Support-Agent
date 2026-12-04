import { prisma } from "../db";

export async function getOrderStatus(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId.trim().toUpperCase() } });
  if (!order) return { found: false, orderId };

  return {
    found: true,
    orderId: order.id,
    status: order.status,
    items: order.items,
    total: order.total.toString(),
    carrier: order.carrier,
    trackingCode: order.trackingCode,
    lastUpdated: order.updatedAt.toISOString(),
  };
}
