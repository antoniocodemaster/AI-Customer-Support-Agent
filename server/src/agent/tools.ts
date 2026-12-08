import type { ChatCompletionTool } from "openai/resources/chat/completions";
import { z } from "zod";
import { escalateToHuman } from "../tools/escalateToHuman";
import { getOrderStatus } from "../tools/getOrderStatus";
import { searchKnowledgeBase } from "../tools/searchKnowledgeBase";

export type ToolContext = { conversationId: string; onEscalate: (ticketId: string) => void };

export const toolDefinitions: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_knowledge_base",
      description:
        "Search the company's support documents (FAQs, shipping, returns, policies). Use it before answering any question about how the company works.",
      parameters: {
        type: "object",
        properties: { query: { type: "string", description: "What to look for, in plain words." } },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_order_status",
      description:
        "Look up an order by its ID (format ORD-1234) and return its status, items and tracking info.",
      parameters: {
        type: "object",
        properties: { orderId: { type: "string", description: "The order ID, e.g. ORD-1001." } },
        required: ["orderId"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "escalate_to_human",
      description:
        "Open a ticket so a human agent follows up. Use it when the customer asks for a person, is upset, or the request needs an action you cannot take (refunds, account changes).",
      parameters: {
        type: "object",
        properties: {
          reason: {
            type: "string",
            description: "Short summary of the issue for the human agent.",
          },
        },
        required: ["reason"],
        additionalProperties: false,
      },
    },
  },
];

const schemas = {
  search_knowledge_base: z.object({ query: z.string().min(1) }),
  get_order_status: z.object({ orderId: z.string().min(1) }),
  escalate_to_human: z.object({ reason: z.string().min(1) }),
};

export async function runTool(name: string, rawArgs: string, ctx: ToolContext): Promise<unknown> {
  let args: unknown;
  try {
    args = JSON.parse(rawArgs || "{}");
  } catch {
    return { error: "Arguments were not valid JSON." };
  }

  switch (name) {
    case "search_knowledge_base": {
      const parsed = schemas.search_knowledge_base.safeParse(args);
      if (!parsed.success) return { error: parsed.error.message };
      return searchKnowledgeBase(parsed.data.query);
    }
    case "get_order_status": {
      const parsed = schemas.get_order_status.safeParse(args);
      if (!parsed.success) return { error: parsed.error.message };
      return getOrderStatus(parsed.data.orderId);
    }
    case "escalate_to_human": {
      const parsed = schemas.escalate_to_human.safeParse(args);
      if (!parsed.success) return { error: parsed.error.message };
      const result = await escalateToHuman(ctx.conversationId, parsed.data.reason);
      ctx.onEscalate(result.ticketId);
      return result;
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}
