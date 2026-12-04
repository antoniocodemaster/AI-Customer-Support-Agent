# AI Customer Support Agent — Proof of Concept

> **Proof of concept.** Scaffolded; not production-ready.

## What this project is

A minimal, local-only AI customer support agent. A customer types a question into a chat window; the agent answers from the company's knowledge base (FAQs, policies, docs), looks up data such as order status, and hands the conversation to a human when it can't help.

The goal is the **smallest working version** of that loop, built so it **costs nothing to run**: the language model runs locally through Ollama, so no paid API is called during development.

### What the POC does

1. **Chat UI:** a single page where the customer talks to the agent.
2. **Answers from the knowledge base (RAG):** support documents are split into chunks, embedded and stored in PostgreSQL with pgvector. For each question, the most relevant chunks are retrieved and given to the model as context.
3. **Tool use:** the model can call a small set of backend functions:
   - `search_knowledge_base(query)`: semantic search over the docs
   - `get_order_status(orderId)`: reads a seeded `orders` table
   - `escalate_to_human(reason)`: creates a support ticket and tells the customer a person will follow up
4. **Conversation history:** conversations and messages are saved in Postgres.

### Out of scope for the POC

Authentication, multi-tenant support, an admin dashboard, real ticketing integrations (Zendesk, etc.), streaming polish, evaluation suites and production deployment.

## Stack

### Frontend

| Technology | Role |
|---|---|
| **React** | UI library for the chat interface |
| **TypeScript** | Type safety across the client |
| **Vite** | Dev server and build tool |
| **Tailwind CSS** | Styling |
| **Zustand** | Client state (current conversation, messages, loading state) |

### Backend

| Technology | Role |
|---|---|
| **Node.js + Express** | HTTP API (`/api/chat`, `/api/conversations`) |
| **TypeScript** | Type safety across the server |
| **Prisma** | ORM, schema and migrations for PostgreSQL |
| **PostgreSQL** | Stores conversations, messages, orders, tickets and document chunks |
| **pgvector** | Postgres extension that stores embeddings and runs similarity search |
| **Docker / Docker Compose** | Runs Postgres with pgvector locally (`pgvector/pgvector` image) |

### AI layer (local, free)

| Technology | Role |
|---|---|
| **Ollama** | Runs models locally and exposes an **OpenAI-compatible API** at `http://localhost:11434/v1` |
| **gpt-oss:20b** | Chat model. Supports tool calling, which the agent loop needs |
| **nomic-embed-text** (proposed) | Embedding model for the knowledge base (768 dimensions) |
| **`openai` npm package** | Client for the OpenAI-compatible endpoint. Only the base URL points at Ollama; no OpenAI account or key is used |

The provider is configured **only through environment variables**, so another OpenAI-compatible provider can be swapped in later without code changes.

> Ollama runs **natively on the host**, not in Docker: on macOS, Docker containers can't use the Apple GPU, so a containerized model would be much slower.

## How it works

```
React chat UI ──POST /api/chat──▶ Express
                                    │
                                    ├─ load conversation history (Prisma → Postgres)
                                    │
                                    ├─ agent loop (self-hosted):
                                    │     send messages + tool definitions to Ollama
                                    │     ├─ model asks for a tool → run it → send the result back → repeat
                                    │     └─ model returns a final answer → exit loop
                                    │
                                    ├─ tools:
                                    │     search_knowledge_base → embed query (Ollama) → pgvector similarity search
                                    │     get_order_status      → Prisma query on orders
                                    │     escalate_to_human     → insert ticket
                                    │
                                    └─ save messages, return the answer
```

The loop has a maximum number of tool-call rounds, so a confused model can't loop forever.

### Knowledge base ingestion

A script (`npm run ingest`) reads Markdown files from `server/knowledge/`, splits them into chunks, embeds each chunk with Ollama and stores the text and vector in a `document_chunks` table.

Prisma has no native `vector` type, so the column is declared as `Unsupported("vector(768)")`. Similarity queries use `prisma.$queryRaw` with pgvector's cosine distance operator (`<=>`).

## Folder structure

```
ai-customer-support-agent/
├── client/                 # React + Vite + Tailwind + Zustand
│   └── src/
│       ├── components/     # ChatWindow, MessageList, MessageInput
│       ├── store/          # Zustand chat store
│       └── api/            # fetch wrappers for the backend
├── server/                 # Express + Prisma
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts         # sample orders
│   ├── knowledge/          # sample FAQ / policy Markdown files
│   └── src/
│       ├── routes/         # chat, conversations
│       ├── agent/          # agent loop, system prompt, tool definitions
│       ├── tools/          # tool implementations
│       ├── llm/            # OpenAI-compatible client configured from env
│       └── scripts/ingest.ts
├── docker-compose.yml      # Postgres + pgvector
└── README.md
```

## Environment variables

```env
# server/.env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/support_agent
LLM_BASE_URL=http://localhost:11434/v1
LLM_API_KEY=ollama            # Ollama ignores it; the client library needs a value
LLM_MODEL=gpt-oss:20b
EMBEDDING_MODEL=nomic-embed-text
EMBEDDING_DIMENSIONS=768
PORT=3001
```

## Prerequisites

- Node.js 20+
- Docker Desktop
- [Ollama](https://ollama.com) installed and running, with the models pulled:

```bash
ollama pull gpt-oss:20b
```

```bash
ollama pull nomic-embed-text
```

`gpt-oss:20b` needs about 16 GB of memory to run comfortably.

## Getting started

1. Start Postgres with pgvector:

```bash
docker compose up -d
```

2. Set up the server (first time only), then start it on http://localhost:3001:

```bash
cd server && cp -n .env.example .env; npm install && npx prisma migrate dev && npx prisma db seed
```

```bash
cd server && npm run ingest
```

```bash
cd server && npm run dev
```

`npm run ingest` needs Ollama running with `nomic-embed-text` pulled. Run it again whenever you change a file in `server/knowledge/`.

3. Start the chat UI on http://localhost:5173 (it proxies `/api` to the server):

```bash
cd client && npm install && npm run dev
```

Try: "Where is my order ORD-1001?", "What's your return policy for headphones?", "I want to talk to a person."

## Cost

Everything runs locally: the model (Ollama), the database (Docker) and the app. **No paid APIs are called.**
