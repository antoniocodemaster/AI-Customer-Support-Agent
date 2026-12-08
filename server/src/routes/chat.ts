import { Router } from "express";
import { z } from "zod";
import { runAgent, type HistoryMessage } from "../agent/runAgent";
import { config } from "../config";
import { prisma } from "../db";

export const chatRouter = Router();

const chatBody = z.object({
  conversationId: z.string().optional(),
  message: z.string().trim().min(1).max(4000),
});

chatRouter.post("/chat", async (req, res, next) => {
  try {
    const parsed = chatBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const { message } = parsed.data;

    const conversation = parsed.data.conversationId
      ? await prisma.conversation.findUnique({ where: { id: parsed.data.conversationId } })
      : await prisma.conversation.create({ data: {} });
    if (!conversation) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }

    await prisma.message.create({
      data: { conversationId: conversation.id, role: "user", content: message },
    });

    const recent = await prisma.message.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: "desc" },
      take: config.agent.historyLimit,
    });
    const history: HistoryMessage[] = recent
      .reverse()
      .map((m) => ({ role: m.role as HistoryMessage["role"], content: m.content }));

    const result = await runAgent(conversation.id, history);

    const saved = await prisma.message.create({
      data: { conversationId: conversation.id, role: "assistant", content: result.reply },
    });

    res.json({
      conversationId: conversation.id,
      message: {
        id: saved.id,
        role: saved.role,
        content: saved.content,
        createdAt: saved.createdAt,
      },
      toolsUsed: result.toolsUsed,
      ticketId: result.ticketId,
    });
  } catch (err) {
    next(err);
  }
});

chatRouter.get("/conversations/:id", async (req, res, next) => {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!conversation) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }
    res.json(conversation);
  } catch (err) {
    next(err);
  }
});
