import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { config } from "../config";
import { llm } from "../llm/client";
import { SYSTEM_PROMPT } from "./systemPrompt";
import { runTool, toolDefinitions } from "./tools";

export type HistoryMessage = { role: "user" | "assistant"; content: string };

export type AgentResult = { reply: string; toolsUsed: string[]; ticketId?: string };

/**
 * Self-hosted agent loop: send the conversation and tool definitions to the model,
 * run any tools it asks for, send results back, and repeat until it answers in text.
 */
export async function runAgent(
  conversationId: string,
  history: HistoryMessage[],
): Promise<AgentResult> {
  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history,
  ];
  const toolsUsed: string[] = [];
  let ticketId: string | undefined;

  for (let round = 0; round <= config.agent.maxToolRounds; round++) {
    const isLastRound = round === config.agent.maxToolRounds;
    const response = await llm.chat.completions.create({
      model: config.llm.model,
      messages,
      // On the last round, withhold tools so the model has to answer.
      ...(isLastRound ? {} : { tools: toolDefinitions }),
    });

    const message = response.choices[0]?.message;
    if (!message) throw new Error("The model returned no message.");

    const toolCalls = (message.tool_calls ?? []).filter((c) => c.type === "function");
    if (toolCalls.length === 0) {
      return {
        reply: message.content?.trim() || "Sorry, I couldn't come up with an answer.",
        toolsUsed,
        ticketId,
      };
    }

    messages.push({ role: "assistant", content: message.content ?? null, tool_calls: toolCalls });

    for (const call of toolCalls) {
      toolsUsed.push(call.function.name);
      let result: unknown;
      try {
        result = await runTool(call.function.name, call.function.arguments, {
          conversationId,
          onEscalate: (id) => (ticketId = id),
        });
      } catch (err) {
        result = { error: err instanceof Error ? err.message : String(err) };
      }
      messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
    }
  }

  return { reply: "Sorry, I got stuck on that one. Could you rephrase?", toolsUsed, ticketId };
}
