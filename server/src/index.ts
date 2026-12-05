import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { config } from "./config";
import { adminRouter } from "./routes/admin";
import { chatRouter } from "./routes/chat";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: config.llm.model, baseURL: config.llm.baseURL });
});

app.use("/api", chatRouter);
app.use("/api/admin", adminRouter);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  const message = err instanceof Error ? err.message : "Internal error";
  const hint = /ECONNREFUSED|fetch failed|Connection error/i.test(message)
    ? " Is Ollama running at LLM_BASE_URL?"
    : "";
  res.status(500).json({ error: message + hint });
};
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port} (model: ${config.llm.model})`);
});
