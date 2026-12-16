import { ProductCategory } from "@prisma/client";
import type { ChatCompletionTool } from "openai/resources/chat/completions";
import { z } from "zod";
import { escalateToHuman } from "../tools/escalateToHuman";
import { getOrderStatus } from "../tools/getOrderStatus";
import { searchKnowledgeBase } from "../tools/searchKnowledgeBase";
import { searchProducts } from "../tools/searchProducts";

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
      name: "search_products",
      description:
        "Search the products the store sells, with their prices and details. Every filter is optional: call it with none to list all products.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              'One or two words from the product\'s name or description, e.g. "headphones". Leave it out for general questions such as "what do you sell?".',
          },
          category: {
            type: "string",
            enum: Object.values(ProductCategory),
            description: "Leave it out to search every category.",
          },
          maxPrice: {
            type: "number",
            description:
              "Highest price to include, in US dollars. Leave it out unless the customer gives a budget.",
          },
        },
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
  // Models often fill in filters they don't need: gpt-oss:20b sends "", "all" or 0 instead of
  // leaving them out. Those count as "no filter". Taken literally, they would hide every product.
  search_products: z.object({
    query: z.string().nullish(),
    category: z
      .string()
      .nullish()
      .transform((value) => z.enum(ProductCategory).safeParse(value?.trim().toLowerCase()).data),
    maxPrice: z
      .number()
      .nullish()
      .transform((value) => (value && value > 0 ? value : undefined)),
  }),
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
    case "search_products": {
      const parsed = schemas.search_products.safeParse(args);
      if (!parsed.success) return { error: parsed.error.message };
      return searchProducts(parsed.data);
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
