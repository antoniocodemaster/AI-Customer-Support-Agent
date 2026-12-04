import { prisma } from "../db";

export async function escalateToHuman(conversationId: string, reason: string) {
  const ticket = await prisma.ticket.create({ data: { conversationId, reason } });
  return { ticketId: ticket.id, status: ticket.status };
}
