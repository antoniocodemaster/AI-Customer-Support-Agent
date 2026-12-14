import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessageParam,
} from "openai/resources/chat/completions";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { config } from "../config";
import { llm } from "../llm/client";
import { runAgent } from "./runAgent";
import { SYSTEM_PROMPT } from "./systemPrompt";
import { runTool } from "./tools";

// The model is the one part of the loop that isn't deterministic, so these tests replace it
// with a scripted fake: each test says what the "model" answers on each call. That way the
// loop itself (running tools, feeding results back, stopping) is tested for free, offline,
// with the same result every time.
vi.mock("../llm/client", () => ({ llm: { chat: { completions: { create: vi.fn() } } } }));
vi.mock("./tools", () => ({
  toolDefinitions: [{ type: "function", function: { name: "fake_tool", parameters: {} } }],
  runTool: vi.fn(),
}));

// The SDK types create() with several overloads (streaming and not), which a mock can't match.
// The loop only awaits a non-streaming response, so the fake is typed as just that.
const create = llm.chat.completions.create as unknown as Mock<
  (params: ChatCompletionCreateParamsNonStreaming) => Promise<unknown>
>;
const tool = vi.mocked(runTool);

/** What the loop sent on each model call, copied at the moment of the call. */
let sent: ChatCompletionCreateParamsNonStreaming[];

/**
 * Makes the fake model give these responses, one per call, in order.
 * runAgent keeps pushing to the same messages array after each call, so the mock's own
 * record (create.mock.calls) would show the final array for every call. Copying the
 * params when each call happens keeps what the model actually saw at that point.
 */
function script(...responses: unknown[]) {
  const queue = [...responses];
  create.mockImplementation(async (params) => {
    sent.push(structuredClone(params));
    if (queue.length === 0) throw new Error("The fake model ran out of scripted responses.");
    return queue.shift();
  });
}

const text = (content: string | null, finish_reason = "stop") => ({
  choices: [{ message: { role: "assistant", content }, finish_reason }],
});

type FakeCall = { id: string; name: string; args: string };
const toolCalls = (...calls: FakeCall[]) => ({
  choices: [
    {
      message: {
        role: "assistant",
        content: null,
        tool_calls: calls.map((c) => ({
          id: c.id,
          type: "function",
          function: { name: c.name, arguments: c.args },
        })),
      },
      finish_reason: "tool_calls",
    },
  ],
});

const history = [{ role: "user" as const, content: "Where is order ORD-1001?" }];
const lastMessage = (call: ChatCompletionCreateParamsNonStreaming) => call.messages.at(-1);
const toolMessages = (call: ChatCompletionCreateParamsNonStreaming) =>
  call.messages.filter(
    (m): m is Extract<ChatCompletionMessageParam, { role: "tool" }> => m.role === "tool",
  );

beforeEach(() => {
  vi.clearAllMocks();
  sent = [];
});

describe("runAgent: answering without tools", () => {
  it("returns the model's text after one call", async () => {
    script(text("  Hi! How can I help?  "));

    const result = await runAgent("conv-1", history);

    expect(result).toEqual({ reply: "Hi! How can I help?", toolsUsed: [], ticketId: undefined });
    expect(create).toHaveBeenCalledTimes(1);
    expect(tool).not.toHaveBeenCalled();
  });

  it("sends the system prompt first, then the history, with model, limits and tools from config", async () => {
    script(text("Hello"));

    await runAgent("conv-1", history);

    const [call] = sent;
    expect(call.messages).toEqual([{ role: "system", content: SYSTEM_PROMPT }, ...history]);
    expect(call.model).toBe(config.llm.model);
    expect(call.max_completion_tokens).toBe(config.llm.maxOutputTokens);
    expect(call.tools).toHaveLength(1);
  });

  it("falls back to an apology when the model returns empty text", async () => {
    script(text("   "));
    const result = await runAgent("conv-1", history);
    expect(result.reply).toBe("Sorry, I couldn't come up with an answer.");
  });

  it("throws when the response has no message at all", async () => {
    script({ choices: [] });
    await expect(runAgent("conv-1", history)).rejects.toThrow("The model returned no message.");
  });
});

describe("runAgent: tool calls", () => {
  it("runs the tool the model asks for and sends the result back before answering", async () => {
    tool.mockResolvedValue({ found: true, status: "shipped" });
    script(
      toolCalls({ id: "call_1", name: "get_order_status", args: '{"orderId":"ORD-1001"}' }),
      text("Your order has shipped."),
    );

    const result = await runAgent("conv-1", history);

    expect(tool).toHaveBeenCalledWith("get_order_status", '{"orderId":"ORD-1001"}', {
      conversationId: "conv-1",
      onEscalate: expect.any(Function),
    });
    expect(result).toEqual({
      reply: "Your order has shipped.",
      toolsUsed: ["get_order_status"],
      ticketId: undefined,
    });

    // The second call carries the model's tool request, then the tool's answer, linked by id.
    const second = sent[1];
    expect(second.messages.at(-2)).toMatchObject({
      role: "assistant",
      tool_calls: [{ id: "call_1", function: { name: "get_order_status" } }],
    });
    expect(lastMessage(second)).toEqual({
      role: "tool",
      tool_call_id: "call_1",
      content: JSON.stringify({ found: true, status: "shipped" }),
    });
  });

  it("runs every tool call in one response, in order, each with its own result", async () => {
    tool.mockImplementation(async (name) => ({ from: name }));
    script(
      toolCalls(
        { id: "call_a", name: "search_knowledge_base", args: '{"query":"returns"}' },
        { id: "call_b", name: "get_order_status", args: '{"orderId":"ORD-1001"}' },
      ),
      text("Done."),
    );

    const result = await runAgent("conv-1", history);

    expect(result.toolsUsed).toEqual(["search_knowledge_base", "get_order_status"]);
    expect(toolMessages(sent[1])).toEqual([
      { role: "tool", tool_call_id: "call_a", content: '{"from":"search_knowledge_base"}' },
      { role: "tool", tool_call_id: "call_b", content: '{"from":"get_order_status"}' },
    ]);
  });

  it("returns the ticket ID when a tool escalates", async () => {
    tool.mockImplementation(async (_name, _args, ctx) => {
      ctx.onEscalate("ticket-7");
      return { ticketId: "ticket-7", status: "open" };
    });
    script(
      toolCalls({ id: "call_1", name: "escalate_to_human", args: '{"reason":"Refund"}' }),
      text("A person will follow up."),
    );

    const result = await runAgent("conv-1", history);

    expect(result.ticketId).toBe("ticket-7");
    expect(result.toolsUsed).toEqual(["escalate_to_human"]);
  });

  it("turns a tool that throws into an error result the model can read, and keeps going", async () => {
    tool.mockRejectedValue(new Error("Database is down"));
    script(
      toolCalls({ id: "call_1", name: "get_order_status", args: '{"orderId":"ORD-1001"}' }),
      text("Sorry, I can't look that up right now."),
    );

    const result = await runAgent("conv-1", history);

    expect(lastMessage(sent[1])).toEqual({
      role: "tool",
      tool_call_id: "call_1",
      content: JSON.stringify({ error: "Database is down" }),
    });
    expect(result.reply).toBe("Sorry, I can't look that up right now.");
  });

  it("ignores tool calls that aren't function calls", async () => {
    script({
      choices: [
        {
          message: {
            role: "assistant",
            content: "Here you go.",
            tool_calls: [{ id: "call_1", type: "custom", custom: { name: "x", input: "" } }],
          },
          finish_reason: "tool_calls",
        },
      ],
    });

    const result = await runAgent("conv-1", history);

    expect(tool).not.toHaveBeenCalled();
    expect(result.reply).toBe("Here you go.");
  });
});

describe("runAgent: stopping", () => {
  const maxRounds = config.agent.maxToolRounds;
  const keepAskingForTools = () =>
    Array.from({ length: maxRounds }, (_, i) =>
      toolCalls({ id: `call_${i}`, name: "search_knowledge_base", args: '{"query":"x"}' }),
    );

  it("withholds tools on the last round, so the model has to answer", async () => {
    tool.mockResolvedValue({ results: [] });
    script(...keepAskingForTools(), text("Here's what I found."));

    const result = await runAgent("conv-1", history);

    expect(create).toHaveBeenCalledTimes(maxRounds + 1);
    for (const call of sent.slice(0, -1)) expect(call.tools).toBeDefined();
    expect(sent.at(-1)?.tools).toBeUndefined();
    expect(result.reply).toBe("Here's what I found.");
    expect(result.toolsUsed).toHaveLength(maxRounds);
  });

  it("gives up with a fallback if the model still asks for tools on the last round", async () => {
    tool.mockResolvedValue({ results: [] });
    script(
      ...keepAskingForTools(),
      toolCalls({ id: "call_last", name: "search_knowledge_base", args: '{"query":"x"}' }),
    );

    const result = await runAgent("conv-1", history);

    expect(create).toHaveBeenCalledTimes(maxRounds + 1);
    expect(result.reply).toBe("Sorry, I got stuck on that one. Could you rephrase?");
  });

  it("explains when the model used its whole token budget without answering", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    script(text("", "length"));

    const result = await runAgent("conv-1", history);

    expect(result.reply).toBe(
      "Sorry, that one took too long to work out. Could you ask it more simply?",
    );
    expect(tool).not.toHaveBeenCalled();
  });

  it("still returns text that was cut off by the token limit", async () => {
    script(text("Returns are accepted within 30 da", "length"));
    const result = await runAgent("conv-1", history);
    expect(result.reply).toBe("Returns are accepted within 30 da");
  });
});
