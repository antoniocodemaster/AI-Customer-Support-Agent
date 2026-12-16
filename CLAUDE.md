# Project Context

## About This Project

Portfolio project: an AI customer support agent (React storefront with an embedded chat widget → Express API → hand-written tool-calling loop → LLM through an OpenAI-compatible API, with RAG on Postgres + pgvector). It runs on two providers with the same code: local Ollama (the default, free: no paid APIs needed) and the OpenAI API (`gpt-4.1-mini` + `text-embedding-3-small`, for the hosted demo). The provider is chosen only from env. Any change must keep working on both. Its README is aimed at recruiters and founders, so keep it accurate and never claim features, tests or results that don't exist.

## Working With Me

- I own every decision in this codebase. Before making a change, explain what you're about to do and why, including the tradeoffs and the concepts behind it, not just the fix.
- **I run these commands myself.** Give me the command in a code block and explain it; don't run it:
  - starting or stopping services: `npm run dev`, `docker compose ...`, `ollama serve`
  - installing or downloading: `npm install`, `ollama pull`, `brew install`
  - changing the database: `prisma migrate`, `db seed`, `npm run ingest`
  - git: `git add`, `git commit`, `git push`
- **Commits and PRs are mine alone.** Never add `Co-Authored-By: Claude`, "Generated with Claude Code" or any other AI attribution to commit messages, the commit commands you give me, or PR descriptions.
- **You may run** read-only checks, type-checks and the tests without asking, and tell me what you ran: `git status`, `git diff`, `git log`, `ollama list`, `ollama show`, port checks, `curl` to local health endpoints, `npm run typecheck`, `npm run build` (client), `npm test` (server and client). The server tests write only to the `support_agent_test` database, never the dev one; the client tests need no server or database.
- These rules are also enforced by deny rules in `.claude/settings.json`.

## Key Directories

- `server/src/app.ts` builds the Express app and exports it (tests import it); `server/src/index.ts` only starts it on a port
- `server/src/agent/`: the agent harness (loop in `runAgent.ts`, tool definitions and validation in `tools.ts`, system prompt)
- `server/src/tools/`: tool implementations (knowledge-base search, product search, order status, escalation)
- `server/src/llm/client.ts`: OpenAI-compatible client and embeddings, configured only from env
- `server/src/knowledge/`: `documents.ts` saves knowledge documents and policy values together with the embedded chunks; `storePolicy.ts` validates the values and fills the documents' placeholders. The `Document` and `StorePolicy` tables are the source of truth
- `server/prisma/seed.ts`: all seed data (products, sample orders and starter policy documents). Products and orders are overwritten on every seed; a document is only added when it's missing
- `client/src/pages/landing/` + `client/src/components/landing/`: the demo *Acme Gadgets* storefront (`/`) that hosts the chat widget (`components/chat/ChatWidget.tsx`). The full-page chat is at `/chat`
- `client/src/store/`: Zustand stores (`chatStore.ts` for the customer chat, `adminStore.ts` for the admin panel, `authStore.ts` for login and the auth dialog)
- `client/src/pages/admin/` + `client/src/components/admin/` + `server/src/routes/admin.ts`: company admin panel (`/admin`) and its API (`/api/admin`). Reads are public; every non-GET admin route needs a session, and editing documents needs the `admin` role (`requireAdmin`)
- `server/src/auth/` + `server/src/routes/auth.ts` + `client/src/store/authStore.ts`: database-session auth (httpOnly cookie, scrypt, Resend reset emails; console fallback when `RESEND_API_KEY` is empty)
- Server tests: `*.test.ts` next to the file they test (Vitest + supertest); shared helpers (database reset, test users, the test-database guard) in `server/src/test/`
- Client tests: `*.test.ts(x)` next to the file they test (Vitest + React Testing Library in jsdom); setup and helpers in `client/src/test/`. Conventions in `client/CLAUDE.md`
- `client/CLAUDE.md`: React standards and the client folder structure

## Standards

- Strict TypeScript everywhere. No `any` without a comment saying why.
- Keep the agent loop hand-written. Don't add agent frameworks (LangChain etc.).
- Model output is untrusted: validate every tool's arguments with zod before running it.
- LLM provider, models and limits come from env vars only (`server/.env`). Never hardcode them, and never commit `.env`.
- Vector queries use parameterized `$queryRaw` / `$executeRaw`. Never build SQL with string concatenation.
- Client state goes in Zustand, styling in Tailwind classes.
- When behavior or setup changes, update the README in the same change.
- Tests never call a real model: mock `../llm/client` (scripted chat responses, fixed embedding vectors). A behavior change in the agent loop, tools, auth or admin routes comes with a test, and so does one in a client store or in the chat, login or reset components. `npm test` passes in each package changed before the change is done.

## Common Commands (I run these)

```bash
docker compose up -d                 # Postgres + pgvector
cd server && npm run dev             # API on :3001
cd client && npm run dev             # store + chat widget on :5173, chat on /chat, admin on /admin (proxies /api)
cd server && npm run ingest          # re-embed every document in the database
cd server && npx prisma migrate dev  # after schema changes
cd server && npm test                # all server tests (needs Postgres running and the test database)
cd server && npm run test:watch      # re-runs affected tests on every save
cd client && npm test                # all client tests (no server or database needed)
cd server && DATABASE_URL=postgresql://postgres:postgres@localhost:5432/support_agent_test npx prisma migrate deploy  # after schema changes, for the test database
```

## Gotchas

- Tests read `server/.env.test` (committed, no secrets), not `server/.env`: Vitest sets those values first and `dotenv` never overwrites them. A new env var goes in `.env.test` too, or code that reads it gets the default (or fails, if it's required). `LLM_BASE_URL` there points at a closed port on purpose, so a call that misses a mock fails instead of reaching a provider.
- The test setup refuses any `DATABASE_URL` whose database name doesn't end in `_test`, because the database tests `TRUNCATE` every table before each test. Never weaken that check.
- Test files run one at a time (`fileParallelism: false`) because they share the test database. Rate limiters count in memory per test file: route tests replace `express-rate-limit` with a pass-through, and only `rateLimit.test.ts` checks the real limits.

- Policy numbers (return window, fees, delivery times, warranty) live in the single `StorePolicy` row. Never hardcode one on the store page or in a document: the page reads `GET /api/store-policy`, and documents use placeholders like `{{returnWindowDays}}`. A new value needs a migration plus `storePolicy.ts` on the server, and `api/storePolicy.ts`, `utils/policyFields.ts` and `StorePolicyForm.tsx` on the client.
- Products live in the `Product` table, and `GET /api/products` feeds both the store page and the admin Products page, and the agent reads the table through `search_products`. Never hardcode a product or a price in the client. There is no editor: change them in `server/prisma/seed.ts` and seed again (a product removed from the file stays in the database), and keep the sample orders there on the same names and prices. Each product's `imageUrl` points to a file in `client/public/images/products/` (or a full URL), so a new product needs an image but no client code. The hero (`HeroProductArt.tsx`) uses three of those files by path.
- Other storefront copy must still match the data the agent reads: the rules written as sentences in `PolicyStrip.tsx`, `FaqSection.tsx` and `SiteFooter.tsx` match the documents. Change them together.
- Editing a document in `seed.ts` doesn't change a database that already has it: edit it in the admin panel. Never write to `Document.content`, `StorePolicy` or `DocumentChunk` directly; use `saveDocument` and `savePolicyValues`, or the search index goes stale.
- No route grants the `admin` role, on purpose: anyone can sign up, and sign-up doesn't verify the email address. Promote an account in the database.

- Embedding size must match everywhere: `vector(768)` in `schema.prisma`, `EMBEDDING_DIMENSIONS`, and the embedding model. OpenAI's `text-embedding-3-small` is asked for 768 via the `dimensions` option. A model that can't produce 768 means a migration.
- Admin `GET` routes must never change data. The auth guard in `routes/admin.ts` lets every `GET`/`HEAD`/`OPTIONS` through without a session, so an action behind a `GET` would be open to anyone. Actions use `POST`/`PATCH`/`DELETE`.
- Prisma is pinned to v6 on purpose. Prisma has no `vector` type, so the column is `Unsupported(...)` and queried with raw SQL.
- Switching provider (or embedding model) needs a new `npm run ingest`. Vectors from different models can't be compared, and a mismatch fails silently: the search just returns the wrong chunks.
- Ollama ignores `max_completion_tokens` (only OpenAI enforces `LLM_MAX_OUTPUT_TOKENS`). Don't switch to `max_tokens`: OpenAI's reasoning models reject it.
- Ollama runs natively on the Mac, not in Docker, so it can use the GPU.
- `gpt-oss:20b` thinks before answering: replies take seconds, and the first one is slower while the model loads.
