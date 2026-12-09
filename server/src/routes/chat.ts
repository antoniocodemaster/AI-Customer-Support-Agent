import { Router } from "express";
import { rateLimit, type AugmentedRequest } from "express-rate-limit";
import { z } from "zod";
import { runAgent, type HistoryMessage } from "../agent/runAgent";
import { config } from "../config";
import { prisma } from "../db";
import { CONTACT_LINE } from "../demo";

export const chatRouter = Router();

const { dailyLimit, limitWindowHours, maxMessageChars } = config.chat;

const chatBody = z.object({
  conversationId: z.string().optional(),
  message: z
    .string()
    .trim()
    .min(1, "Please type a message.")
    .max(
      maxMessageChars,
      `Messages can be at most ${maxMessageChars.toLocaleString("en-US")} characters.`,
    ),
});

const timeUntil = (date: Date | undefined) => {
  const minutes = Math.ceil(((date?.getTime() ?? Date.now()) - Date.now()) / 60_000);
  if (minutes < 60) return `in about ${Math.max(minutes, 1)} minute${minutes > 1 ? "s" : ""}`;
  const hours = Math.round(minutes / 60);
  return `in about ${hours} hour${hours > 1 ? "s" : ""}`;
};

// Each visitor IP gets `dailyLimit` messages per window, counted in memory (resets on restart).
// Failed requests (invalid input, model errors) don't use up the visitor's quota.
const chatLimiter = rateLimit({
  windowMs: limitWindowHours * 60 * 60 * 1000,
  limit: dailyLimit,
  skipFailedRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => {
    const { resetTime } = (req as AugmentedRequest).rateLimit;
    res.status(429).json({
      // Markdown: the chat renders the link, opening in a new tab.
      error:
        `Thanks for trying this demo! To keep costs low, Antonio limits each visitor to ` +
        `${dailyLimit} messages per day, so you can chat again ${timeUntil(resetTime)}. ` +
        CONTACT_LINE,
    });
  },
});

// Who answers: null when the model runs on this machine (Ollama), otherwise the provider's name.
const llmHost = new URL(config.llm.baseURL).hostname;
const llmProvider = ["localhost", "127.0.0.1", "[::1]"].includes(llmHost)
  ? null
  : llmHost === "api.openai.com"
    ? "OpenAI"
    : llmHost;

// Lets the client cap the textarea at the length the server accepts and name the provider.
chatRouter.get("/chat/settings", (_req, res) => {
  res.json({ maxMessageChars, llmProvider });
});

chatRouter.post("/chat", chatLimiter, async (req, res, next) => {
  try {
    const parsed = chatBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request." });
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
