import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name} (see server/.env.example)`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  llm: {
    baseURL: required("LLM_BASE_URL"),
    apiKey: process.env.LLM_API_KEY || "ollama",
    model: required("LLM_MODEL"),
    maxOutputTokens: Number(process.env.LLM_MAX_OUTPUT_TOKENS ?? 2000),
  },
  embedding: {
    model: required("EMBEDDING_MODEL"),
    dimensions: Number(process.env.EMBEDDING_DIMENSIONS ?? 768),
  },
  agent: {
    maxToolRounds: Number(process.env.AGENT_MAX_TOOL_ROUNDS ?? 5),
    historyLimit: Number(process.env.AGENT_HISTORY_LIMIT ?? 20),
  },
  chat: {
    dailyLimit: Number(process.env.CHAT_DAILY_LIMIT ?? 20),
    limitWindowHours: Number(process.env.CHAT_LIMIT_WINDOW_HOURS ?? 24),
    maxMessageChars: Number(process.env.CHAT_MAX_MESSAGE_CHARS ?? 1000),
  },
};
