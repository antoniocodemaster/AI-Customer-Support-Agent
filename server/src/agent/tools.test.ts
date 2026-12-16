import { beforeEach, describe, expect, it, vi } from "vitest";
import { escalateToHuman } from "../tools/escalateToHuman";
import { getOrderStatus } from "../tools/getOrderStatus";
import { searchKnowledgeBase } from "../tools/searchKnowledgeBase";
import { searchProducts } from "../tools/searchProducts";
import { runTool, toolDefinitions, type ToolContext } from "./tools";

// Replace the real tool implementations (database and embeddings) with stubs.
// These tests cover only the layer between the model and the tools: parsing and validating
// the model's arguments, and dispatching to the right tool. vi.mock is hoisted above the
// imports, so tools.ts receives the stubs.
vi.mock("../tools/searchKnowledgeBase", () => ({ searchKnowledgeBase: vi.fn() }));
vi.mock("../tools/searchProducts", () => ({ searchProducts: vi.fn() }));
vi.mock("../tools/getOrderStatus", () => ({ getOrderStatus: vi.fn() }));
vi.mock("../tools/escalateToHuman", () => ({ escalateToHuman: vi.fn() }));

const search = vi.mocked(searchKnowledgeBase);
const products = vi.mocked(searchProducts);
const orderStatus = vi.mocked(getOrderStatus);
const escalate = vi.mocked(escalateToHuman);

let ctx: ToolContext;

beforeEach(() => {
  vi.clearAllMocks();
  ctx = { conversationId: "conv-1", onEscalate: vi.fn() };
});

describe("runTool: arguments the model gets wrong", () => {
  it("rejects arguments that are not valid JSON, without running the tool", async () => {
    const result = await runTool("search_knowledge_base", '{"query": "returns"', ctx);
    expect(result).toEqual({ error: "Arguments were not valid JSON." });
    expect(search).not.toHaveBeenCalled();
  });

  it("treats empty arguments as {} and rejects the missing field", async () => {
    const result = await runTool("search_knowledge_base", "", ctx);
    expect(result).toHaveProperty("error");
    expect(search).not.toHaveBeenCalled();
  });

  it("rejects a missing required field", async () => {
    const result = await runTool("get_order_status", '{"order": "ORD-1001"}', ctx);
    expect(result).toHaveProperty("error");
    expect(orderStatus).not.toHaveBeenCalled();
  });

  it("rejects an empty string", async () => {
    const result = await runTool("search_knowledge_base", '{"query": ""}', ctx);
    expect(result).toHaveProperty("error");
    expect(search).not.toHaveBeenCalled();
  });

  it("rejects a value of the wrong type", async () => {
    const result = await runTool("get_order_status", '{"orderId": 1001}', ctx);
    expect(result).toHaveProperty("error");
    expect(orderStatus).not.toHaveBeenCalled();
  });

  it("rejects JSON that is not an object", async () => {
    const result = await runTool("search_knowledge_base", '"returns"', ctx);
    expect(result).toHaveProperty("error");
    expect(search).not.toHaveBeenCalled();
  });

  it("drops extra keys the model invents instead of passing them on", async () => {
    search.mockResolvedValue({ results: [] });
    await runTool("search_knowledge_base", '{"query": "returns", "limit": 999}', ctx);
    expect(search).toHaveBeenCalledWith("returns");
  });

  it("rejects a product search whose price isn't a number", async () => {
    const result = await runTool("search_products", '{"maxPrice": "50"}', ctx);
    expect(result).toHaveProperty("error");
    expect(products).not.toHaveBeenCalled();
  });

  it("rejects a tool name that doesn't exist", async () => {
    const result = await runTool("issue_refund", '{"amount": 100}', ctx);
    expect(result).toEqual({ error: "Unknown tool: issue_refund" });
  });
});

describe("runTool: valid calls", () => {
  it("runs search_knowledge_base with the query and returns its result", async () => {
    const found = { results: [{ source: "returns.md", score: "0.900", content: "30 days" }] };
    search.mockResolvedValue(found);

    const result = await runTool("search_knowledge_base", '{"query": "return policy"}', ctx);

    expect(search).toHaveBeenCalledWith("return policy");
    expect(result).toEqual(found);
  });

  it("runs search_products with the filters", async () => {
    const found = { total: 0, products: [] };
    products.mockResolvedValue(found);

    const result = await runTool("search_products", '{"category": "audio", "maxPrice": 60}', ctx);

    expect(products).toHaveBeenCalledWith({ category: "audio", maxPrice: 60 });
    expect(result).toEqual(found);
  });

  // Real arguments from gpt-oss:20b, which fills in every filter instead of leaving it out.
  it.each([
    ["no filters", "{}"],
    ["null filters", '{"category": null, "maxPrice": null}'],
    ["empty filters", '{"category": "", "maxPrice": 0}'],
    ["a made-up category", '{"category": "All", "maxPrice": 0}'],
  ])("searches all products when the model sends %s", async (_case, args) => {
    await runTool("search_products", args, ctx);
    expect(products).toHaveBeenCalledWith({ category: undefined, maxPrice: undefined });
  });

  it("understands a category in any case", async () => {
    await runTool("search_products", '{"category": "Audio"}', ctx);
    expect(products).toHaveBeenCalledWith({ category: "audio", maxPrice: undefined });
  });

  it("runs get_order_status with the order ID", async () => {
    orderStatus.mockResolvedValue({ found: false, orderId: "ORD-9999" });

    const result = await runTool("get_order_status", '{"orderId": "ORD-9999"}', ctx);

    expect(orderStatus).toHaveBeenCalledWith("ORD-9999");
    expect(result).toEqual({ found: false, orderId: "ORD-9999" });
  });

  it("runs escalate_to_human for this conversation and reports the ticket", async () => {
    escalate.mockResolvedValue({ ticketId: "ticket-1", status: "open" });

    const result = await runTool("escalate_to_human", '{"reason": "Wants a refund"}', ctx);

    expect(escalate).toHaveBeenCalledWith("conv-1", "Wants a refund");
    expect(ctx.onEscalate).toHaveBeenCalledWith("ticket-1");
    expect(result).toEqual({ ticketId: "ticket-1", status: "open" });
  });

  it("opens no ticket when escalate_to_human gets invalid arguments", async () => {
    await runTool("escalate_to_human", '{"reason": ""}', ctx);
    expect(escalate).not.toHaveBeenCalled();
    expect(ctx.onEscalate).not.toHaveBeenCalled();
  });
});

describe("toolDefinitions", () => {
  // The model only sees toolDefinitions; runTool only knows its switch cases.
  // If someone adds a tool to one and not the other, the model would call a tool
  // that answers "Unknown tool".
  it.each(toolDefinitions.map((t) => (t.type === "function" ? t.function.name : t.type)))(
    "%s is handled by runTool",
    async (name) => {
      const result = await runTool(name, "{}", ctx);
      expect(result).not.toEqual({ error: `Unknown tool: ${name}` });
    },
  );
});
