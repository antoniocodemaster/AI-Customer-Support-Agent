import { prisma } from "../db";

// Public tracking pages, keyed by carrier name as stored on the order.
// The link is built here, in code, so the model never has to guess one.
const TRACKING_URLS: Record<string, (code: string) => string> = {
  UPS: (code) => `https://www.ups.com/track?tracknum=${encodeURIComponent(code)}`,
  FEDEX: (code) => `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(code)}`,
  USPS: (code) =>
    `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(code)}`,
};

function trackingUrl(carrier: string | null, code: string | null): string | null {
  if (!carrier || !code) return null;
  return TRACKING_URLS[carrier.toUpperCase()]?.(code) ?? null;
}

export async function getOrderStatus(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId.trim().toUpperCase() } });
  if (!order) return { found: false, orderId };

  // No timestamps on purpose: updatedAt is when the row changed, and the model
  // kept presenting it as a ship date. There is no real ship date to give.
  return {
    found: true,
    orderId: order.id,
    status: order.status,
    items: order.items,
    total: order.total.toString(),
    carrier: order.carrier,
    trackingCode: order.trackingCode,
    trackingUrl: trackingUrl(order.carrier, order.trackingCode),
  };
}
