import { Router } from "express";
import { z } from "zod";
import { requireAdmin } from "../auth/requireAdmin";
import { requireAuth } from "../auth/requireAuth";
import { prisma } from "../db";
import { saveDocument, savePolicyValues } from "../knowledge/documents";
import {
  fillPlaceholders,
  getPolicyValues,
  policyValuesSchema,
  unknownPlaceholders,
} from "../knowledge/storePolicy";

// Company admin API. A public demo: anyone can read it, but changing anything needs a login,
// and editing the knowledge base needs an admin account.
// Express 5 forwards rejected promises to the error handler, so no try/catch here.
export const adminRouter = Router();

// Safe by default: every route that isn't a read needs a session, including ones added later.
const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
adminRouter.use((req, res, next) =>
  READ_METHODS.has(req.method) ? next() : requireAuth(req, res, next),
);

const LIST_LIMIT = 100;
const ticketStatus = z.enum(["open", "resolved"]);

adminRouter.get("/stats", async (_req, res) => {
  const [conversations, messages, openTickets, tickets, orders] = await Promise.all([
    prisma.conversation.count(),
    prisma.message.count(),
    prisma.ticket.count({ where: { status: "open" } }),
    prisma.ticket.count(),
    prisma.order.count(),
  ]);
  res.json({ conversations, messages, openTickets, tickets, orders });
});

adminRouter.get("/conversations", async (_req, res) => {
  const conversations = await prisma.conversation.findMany({
    orderBy: { createdAt: "desc" },
    take: LIST_LIMIT,
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      tickets: { select: { status: true } },
      _count: { select: { messages: true } },
    },
  });

  res.json(
    conversations.map((c) => ({
      id: c.id,
      createdAt: c.createdAt,
      messageCount: c._count.messages,
      lastMessage: c.messages[0]
        ? {
            role: c.messages[0].role,
            content: c.messages[0].content,
            createdAt: c.messages[0].createdAt,
          }
        : null,
      openTickets: c.tickets.filter((t) => t.status === "open").length,
    })),
  );
});

adminRouter.get("/conversations/:id", async (req, res) => {
  const conversation = await prisma.conversation.findUnique({
    where: { id: req.params.id },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      tickets: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!conversation) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }
  res.json(conversation);
});

adminRouter.get("/tickets", async (req, res) => {
  const status =
    req.query.status === undefined ? undefined : ticketStatus.safeParse(req.query.status);
  if (status && !status.success) {
    res.status(400).json({ error: "status must be 'open' or 'resolved'" });
    return;
  }

  const tickets = await prisma.ticket.findMany({
    where: status ? { status: status.data } : {},
    orderBy: { createdAt: "desc" },
    take: LIST_LIMIT,
    include: {
      // The customer's first message gives context for the escalation.
      conversation: {
        select: { messages: { where: { role: "user" }, orderBy: { createdAt: "asc" }, take: 1 } },
      },
    },
  });

  res.json(
    tickets.map((t) => ({
      id: t.id,
      conversationId: t.conversationId,
      reason: t.reason,
      status: t.status,
      createdAt: t.createdAt,
      firstCustomerMessage: t.conversation.messages[0]?.content ?? null,
    })),
  );
});

const ticketUpdate = z.object({ status: ticketStatus });

adminRouter.patch("/tickets/:id", async (req, res) => {
  const parsed = ticketUpdate.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await prisma.ticket.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }

  const ticket = await prisma.ticket.update({
    where: { id: req.params.id },
    data: { status: parsed.data.status },
  });
  res.json(ticket);
});

adminRouter.get("/orders", async (_req, res) => {
  const orders = await prisma.order.findMany({ orderBy: { id: "asc" }, take: LIST_LIMIT });
  res.json(orders.map((o) => ({ ...o, total: o.total.toString() })));
});

adminRouter.get("/documents", async (_req, res) => {
  const [documents, policy] = await Promise.all([
    prisma.document.findMany({
      orderBy: { title: "asc" },
      include: { _count: { select: { chunks: true } } },
    }),
    getPolicyValues(),
  ]);
  res.json(
    documents.map((d) => ({
      id: d.id,
      title: d.title,
      content: d.content,
      // What the agent reads: the same text with the policy values filled in.
      renderedContent: fillPlaceholders(d.content, policy),
      updatedAt: d.updatedAt,
      chunkCount: d._count.chunks,
    })),
  );
});

const MAX_DOCUMENT_CHARS = 10_000;
const documentUpdate = z.object({
  content: z
    .string()
    .trim()
    .min(1, "A document can't be empty.")
    .max(MAX_DOCUMENT_CHARS, `A document can have up to ${MAX_DOCUMENT_CHARS} characters.`),
});

// Admins only: the agent repeats this text to customers, and anyone can create an account.
adminRouter.patch("/documents/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const parsed = documentUpdate.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }

  // A typo would reach customers as literal {{text}}, so it's refused instead.
  const unknown = unknownPlaceholders(parsed.data.content);
  if (unknown.length > 0) {
    res.status(400).json({ error: `Unknown placeholder: {{${unknown[0]}}}` });
    return;
  }

  // Checked before saving, so an unknown ID doesn't cost an embedding call.
  const existing = await prisma.document.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    res.status(404).json({ error: "Document not found" });
    return;
  }

  const { title, content, renderedContent, updatedAt, chunkCount } = await saveDocument(
    id,
    parsed.data.content,
  );
  res.json({ id, title, content, renderedContent, updatedAt, chunkCount });
});

// The public read is GET /api/store-policy, because the store page uses it too.
adminRouter.patch("/store-policy", requireAdmin, async (req, res) => {
  const parsed = policyValuesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }
  res.json(await savePolicyValues(parsed.data));
});
