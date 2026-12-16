import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import OpenAI from "openai";
import { config } from "./config";
import { CONTACT_LINE } from "./demo";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { chatRouter } from "./routes/chat";
import { productsRouter } from "./routes/products";
import { storePolicyRouter } from "./routes/storePolicy";

// Builds the Express app without starting it, so tests can send it requests in memory
// (supertest) and index.ts can start it on a port.
export const app = express();
// Behind Caddy (and the Vite proxy) every request comes from this machine. Trust X-Forwarded-For
// only from loopback proxies, so req.ip is the real visitor and can't be spoofed from outside.
app.set("trust proxy", "loopback");
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: config.llm.model, baseURL: config.llm.baseURL });
});

app.use("/api/auth", authRouter);
app.use("/api/store-policy", storePolicyRouter);
app.use("/api/products", productsRouter);
app.use("/api", chatRouter);
app.use("/api/admin", adminRouter);

// OpenAI's 429 codes for "no money left": the project's hard spend limit or prepaid credits ran out.
const BUDGET_ERROR_CODES = new Set([
  "project_spend_limit_exceeded",
  "credit_balance_exhausted",
  "insufficient_quota",
]);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  if (err instanceof OpenAI.APIError && err.status === 429) {
    const outOfBudget = BUDGET_ERROR_CODES.has(err.code ?? "");
    res.status(503).json({
      error: outOfBudget
        ? `This demo has used its AI budget for the month, so the assistant is resting until next month. ${CONTACT_LINE}`
        : "The assistant is busy right now. Please try again in a minute.",
    });
    return;
  }
  const message = err instanceof Error ? err.message : "Internal error";
  const hint = /ECONNREFUSED|fetch failed|Connection error/i.test(message)
    ? " Is Ollama running at LLM_BASE_URL?"
    : "";
  res.status(500).json({ error: message + hint });
};
app.use(errorHandler);
