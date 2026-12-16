# AI Customer Support Agent

**A tool-using AI support agent with retrieval-augmented generation (RAG), built end to end in TypeScript. It runs free on local models with Ollama, or on the OpenAI API for a hosted deployment.**

**▶ Live demo: [ai-support-agent.antonioflores.me](https://ai-support-agent.antonioflores.me/)** · the chat opens by itself after a few seconds · the admin panel is at [`/admin`](https://ai-support-agent.antonioflores.me/admin)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL%20%2B%20pgvector-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-000000?logo=ollama&logoColor=white)
![OpenAI API](https://img.shields.io/badge/OpenAI%20API-412991)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

A customer browses a demo storefront for a fictional electronics store, *Acme Gadgets*, and opens the support chat from a bubble in the corner, the way it works on a real shop. The agent decides on its own when to **search the help center**, **search the products**, **look up an order in the database**, or **hand the conversation to a human**, and answers only from what those tools return.

The agent loop is written from scratch rather than taken from an agent framework, so every step (prompting, tool calling, validation, limits) is visible in the code.

## Demo

Try it live at **[ai-support-agent.antonioflores.me](https://ai-support-agent.antonioflores.me/)**. The live demo runs on the OpenAI API (`gpt-4.1-mini`), and each visitor can send 20 messages a day. Good first questions are in [Try it](#try-it).

**Storefront with the support agent** (`/`). A demo *Acme Gadgets* store with the agent in a chat widget, the way support chat appears on a real shop. Asked to track an order, the agent calls the `get_order_status` tool and answers from the database record, and the tools it used are shown under each reply. The same chat also has a full-page view at `/chat`.

<p align="center">
  <img src="docs/screenshots/storefront-chat-widget.webp" alt="Acme Gadgets storefront with illustrated product cards and the support chat open: the customer asks where order ORD-1001 is, and the agent replies that it has shipped with UPS, with a tracking link and a Looked up order chip showing it used the get_order_status tool" width="900">
</p>

**Company admin panel** (`/admin`). Staff can review conversations, work the ticket queue, see the same orders and policy documents the agent reads, and browse the store's products.

<p align="center">
  <img src="docs/screenshots/admin-orders.webp" alt="Admin panel with a dark sidebar, on the Orders page: four orders with customer, items, total, a colored status badge and tracking" width="900">
</p>

---

## Highlights

- **Custom agent harness.** A hand-written tool-calling loop with a cap on tool rounds, schema-validated tool arguments, and error handling that returns tool failures to the model instead of crashing the request.
- **RAG on Postgres.** Help-center documents live in PostgreSQL, where they are also stored as embedded chunks with **pgvector**. Questions are matched by meaning (cosine similarity), not by keywords.
- **Real actions, not just chat.** The agent reads live product and order data and opens support tickets through typed backend functions.
- **Chat widget on a demo storefront.** The agent opens from a floating chat bubble on a store page that reads its products and policy numbers from the same database. Every chat starts with a greeting that says what the assistant can help with. The greeting is fixed text in the client, so it appears instantly and costs no model call. Under it, quick-reply buttons offer common questions until the visitor sends a first message, and each reply shows the tools the agent used as labeled chips. On screens 640px and wider, the widget opens by itself after 5 seconds on every page load, unless the visitor already opened it on that page. The input doesn't take focus when the widget opens this way. The store page also has category filters on the product grid and an FAQ that shows the same policy numbers the agent uses.
- **Usage limits for a public demo.** Each visitor IP can send 20 messages per 24 hours (configurable), and messages are capped at 1,000 characters. Over the limit, the chat shows a friendly "come back later" message. Counts are kept in memory, so they reset when the server restarts. With OpenAI, every model call is also capped by `LLM_MAX_OUTPUT_TOKENS`, and if the project's monthly budget runs out, visitors see a friendly message instead of an error.
- **Company admin panel.** Staff can review every conversation transcript, see orders and products, and work the queue of escalated tickets, marking them resolved when a human has followed up.
- **Editable knowledge base.** The policies the agent answers from live in Postgres. Anyone can read them on the admin panel's Knowledge page, and admin accounts can edit them. Saving embeds the new text first, then replaces the document and its search index in one transaction, so the agent answers from the new version right away, and a failed save leaves the old one in place.
- **One source for policy numbers.** Facts like the return window, shipping prices and warranty length are stored once. The store page reads them from the API, and the agent's documents refer to them with placeholders such as `{{returnWindowDays}}`. An admin changes 30 days to 10 in one form, and the page and the agent change together.
- **Public, read-only admin with real auth.** Anyone can browse the admin panel. Changing anything (resolving or reopening a ticket) needs an account: a logged-out visitor who clicks an action gets a dialog to log in, create an account or reset their password, and the action runs once they're in. The server enforces it, not just the UI: every admin route that isn't a read returns 401 without a valid session, and editing the knowledge base returns 403 unless the account has the `admin` role. New accounts never get that role: it is granted directly in the database. Sessions are stored in Postgres behind an httpOnly cookie, passwords are hashed with scrypt, and password reset links are emailed through [Resend](https://resend.com), work once and expire after 30 minutes.
- **Runs on Ollama or OpenAI.** The LLM is reached through the OpenAI-compatible API, so the same code runs on either provider, chosen by environment variables:
  - **Ollama (default, free):** chat and embedding models run locally. No API keys, no usage bills, and no data leaves the machine.
  - **OpenAI API:** `gpt-4.1-mini` and `text-embedding-3-small`, for a server without a GPU, such as a hosted demo.

  The chat header shows which one is answering ("runs locally" or "powered by OpenAI").
- **Full-stack TypeScript.** React + Zustand on the client, Express + Prisma on the server, strict typing throughout.
- **Automated tests, server and client.** On the server, [Vitest](https://vitest.dev) unit tests for tool-argument validation and the agent loop (run against a scripted fake model), plus API and database tests for RAG retrieval, sign-up, login, logout, password reset, the admin auth guard and knowledge-base editing. They need no model and no API key, and they run against a separate test database. On the client, tests for the Zustand stores and the main components with [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/), including the login-then-continue flow and the sanitizing of model replies before they are shown.

## Architecture

```mermaid
flowchart LR
    UI["Storefront + chat widget<br/>(React · Vite · Tailwind · Zustand)"] -- "POST /api/chat" --> API["Express API<br/>(TypeScript)"]
    API --> Agent["Agent harness<br/>(tool-calling loop)"]
    Agent -- "chat + tool definitions" --> LLM["LLM: Ollama gpt-oss:20b<br/>or OpenAI gpt-4.1-mini"]
    Agent --> Tools["Tools"]
    Tools -- "embed query" --> EMB["Embeddings: Ollama nomic-embed-text<br/>or OpenAI text-embedding-3-small"]
    Tools -- "vector search · products · orders · tickets" --> DB[("PostgreSQL<br/>+ pgvector")]
    API -- "conversation history" --> DB
    Admin["Admin panel<br/>(/admin)"] -- "/api/admin" --> API
    API -- "embed edited documents" --> EMB
```

| Layer | Responsibility |
|---|---|
| **Client** | Demo storefront (`/`) with the chat as a floating widget; full-page chat (`/chat`); both with optimistic updates and persistence across reloads; company admin panel (`/admin`) |
| **API** | Chat, admin and auth endpoints (database sessions), request validation, conversation storage, error handling |
| **Agent harness** | Builds the context, runs the tool-calling loop, enforces limits |
| **Tools** | `search_knowledge_base`, `search_products`, `get_order_status`, `escalate_to_human` |
| **Data** | Conversations, messages, products, orders, tickets, policy values, policy documents and their embeddings in one Postgres database |

## How the agent works

```mermaid
sequenceDiagram
    participant C as Customer
    participant H as Agent harness
    participant M as LLM (Ollama or OpenAI)
    participant T as Tools
    C->>H: "Can I return headphones I opened?"
    H->>M: system prompt + history + tool definitions
    M-->>H: call search_knowledge_base("return opened headphones")
    H->>T: validate arguments (zod), run tool
    T-->>H: top matching chunks from "Returns and refunds"
    H->>M: tool result
    M-->>H: final answer grounded in the policy
    H-->>C: "Opened headphones can only be returned if defective..."
```

1. The harness sends the model the system prompt, the recent conversation and the available tools.
2. If the model requests tools, the harness validates each call's arguments against a schema, runs it, and sends the result back.
3. The loop repeats until the model answers in text. On the last allowed round, tools are withheld so the model must answer.
4. Tool errors (bad arguments, failed queries) go back to the model as results, so it can recover or apologize instead of the request failing.

Core files: [`runAgent.ts`](server/src/agent/runAgent.ts) · [`tools.ts`](server/src/agent/tools.ts) · [`systemPrompt.ts`](server/src/agent/systemPrompt.ts)

## RAG pipeline

The `Document` table (text) and the `StorePolicy` table (numbers) are the source of truth, and `DocumentChunk` is the search index built from them. The seed script (`server/prisma/seed.ts`) adds the starter documents to a new database, and never overwrites an edited document.

**Ingestion** (when an admin saves a document or a policy value, or `npm run ingest` for all documents): Markdown from the `Document` table → placeholders filled in with the policy values → split into paragraph-aligned chunks of up to 1,000 characters → embedded with `nomic-embed-text` on Ollama or `text-embedding-3-small` on OpenAI (768 dimensions either way: the OpenAI model is asked for 768) → stored in a `vector(768)` column.

**Retrieval** (per question): the question is embedded with the same model, and pgvector returns the closest chunks by cosine distance (`<=>`). The model answers from those chunks and is instructed to say so when the documents don't cover the question.

## Engineering decisions

| Decision | Why |
|---|---|
| **Hand-written agent loop instead of a framework** | Full control and visibility over prompting, tool execution and failure modes. Easy to add approval steps, logging or limits. |
| **pgvector instead of a separate vector database** | One database for relational and vector data: fewer services, transactional consistency, and joins between embeddings and business data. |
| **OpenAI-compatible client** | One integration works with Ollama, OpenAI and other compatible providers. The provider is chosen by environment variables. |
| **Local models via Ollama** | Free and private development. Ollama runs natively rather than in Docker so it can use the Apple Silicon GPU. |
| **OpenAI for a hosted deployment** | A small server has no GPU for a 20B-parameter model. `gpt-4.1-mini` supports tool calling at a low price, and spending is bounded by a hard limit on the OpenAI project, a per-call output token cap and per-visitor message limits. |
| **Schema validation on tool arguments (zod)** | Model output is untrusted input. Invalid arguments are rejected before they reach the database, and the placeholders models send for filters they don't need (`""`, `"all"`, `0`) count as no filter. |
| **Bounded tool rounds** | Prevents runaway loops and unbounded latency when the model gets confused. |
| **SQL filters for product search** | Products are structured data, and "under $50" needs an exact answer, so the tool filters by words, category and price in SQL instead of using embeddings. Results are always current, with nothing to re-index. Words miss what meaning would catch ("something for music"), so when none match, the tool returns the other products with a note and the model decides whether one fits. |
| **Raw SQL for vector queries** | Prisma has no native `vector` type. The column is declared `Unsupported("vector(768)")` and queried with parameterized `$queryRaw`. |
| **Storefront content comes from the database** | The store page and the admin panel read products and prices from the same `Product` table, and the policy numbers come from the same row as the agent's. Each product row also stores its image URL, which points to an SVG file served by the client, so adding a product needs no client code. Orders keep their own copy of product names and totals, so a price change never rewrites what a customer paid. Rules written as sentences, such as "opened headphones can only be returned if defective", are still fixed text on the page. If something can't be loaded, the page says so or leaves the numbers out, instead of showing ones that may be wrong. |
| **Typed columns for policy values** | One row with real columns instead of a key/value table, so Postgres and TypeScript both check the types. The cost: a new fact needs a small migration. |
| **Embed first, then one transaction** | Embedding is a slow network call that can fail, so it runs before anything is written. The new text or values and the chunks they affect are then saved together, so the agent never searches a half-updated policy. |
| **Database sessions instead of JWT** | One server and one database, so JWT's main benefit (checking a token without a database) doesn't apply, and revoking a JWT early needs extra machinery. A session is a random token in an httpOnly cookie, and the database keeps only its SHA-256 hash. Logging out deletes the row, and a password reset deletes all of the user's sessions. A mobile app could send the same token in an `Authorization: Bearer` header. |
| **Auth that doesn't leak who has an account** | Login answers "wrong email or password" for both cases and runs a password check even for unknown emails, so timing gives nothing away. "Forgot password" always answers the same way. Login, sign-up and reset are rate-limited per IP. |
| **A fake model in the tests** | The model is the one part that gives different answers each run and costs money. The tests replace it with scripted responses, so the loop, the tools and the retrieval SQL are checked offline, for free, with the same result every time. How well the real model answers is a separate question for an evaluation suite (see the roadmap). |
| **Dimension check on embeddings** | Changing the embedding model without migrating the schema fails fast with a clear error instead of storing incompatible vectors. |

## Tech stack

| Area | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, React Router, Tailwind CSS v4, Zustand, react-markdown + remark-gfm |
| **Backend** | Node.js, Express 5, TypeScript, Prisma, zod, Resend (password reset emails) |
| **Testing** | Vitest, supertest, React Testing Library, jsdom |
| **Data** | PostgreSQL 17, pgvector, Docker Compose |
| **AI** | Ollama with `gpt-oss:20b` (chat + tool calling) and `nomic-embed-text` (embeddings), or the OpenAI API with `gpt-4.1-mini` and `text-embedding-3-small`; both through the `openai` SDK |

## Getting started

### Prerequisites

- Node.js 20+
- Docker
- [Ollama](https://ollama.com), with the two models pulled (`gpt-oss:20b` needs about 16 GB of memory). To use OpenAI instead, skip this and see [Using OpenAI instead of Ollama](#using-openai-instead-of-ollama).

```bash
ollama pull gpt-oss:20b
```

```bash
ollama pull nomic-embed-text
```

### Run it

1. Start PostgreSQL with pgvector:

```bash
docker compose up -d
```

2. Set up the server (first time only): environment file, dependencies, migrations, products, sample orders and starter policy documents:

```bash
cd server && cp -n .env.example .env; npm install && npx prisma migrate dev && npx prisma db seed
```

3. Embed the knowledge base. Saving a document in the admin panel embeds it again by itself, so you only repeat this after changing the embedding model:

```bash
cd server && npm run ingest
```

4. Start the API on http://localhost:3001:

```bash
cd server && npm run dev
```

5. In a second terminal, start the client, then open the Acme Gadgets store on **http://localhost:5173** and click the chat bubble in the bottom-right corner (or go to **http://localhost:5173/chat** for the full-page chat):

```bash
cd client && npm install && npm run dev
```

### Try it

- "Where is my order ORD-1001?" → `get_order_status`
- "What do you sell for under $50?" → `search_products`
- "Can I return headphones I already opened?" → `search_knowledge_base`
- "I want to talk to a person." → `escalate_to_human` (opens a ticket)
- "Give me a lemon tart recipe" or "Count from 0 to 1,000" → declines: the agent only helps with the store

Each reply shows which tools the agent used.

Then open the company admin panel at **http://localhost:5173/admin** (or click **Store admin** in the store's menu) to see the conversation, the ticket it opened, the orders, the products, and the policy documents the agent searches. To resolve the ticket from the Tickets page, create an account in the dialog that opens.

To edit the policies on the **Knowledge** page, make your account an admin (with your own email), then reload the page:

```bash
docker compose exec db psql -U postgres -d support_agent -c "UPDATE \"User\" SET role = 'admin' WHERE email = 'you@example.com'"
```

To try password reset locally, click **Forgot password?** in the login dialog. Without `RESEND_API_KEY`, no email is sent: the server prints it, reset link included, in its terminal.

> The admin panel is public and read-only for visitors, so on the live demo anyone can read other visitors' chat transcripts. The chat says so under the message box.

### Formatting

The client and the server are formatted with [Prettier](https://prettier.io), using the same rules (`client/.prettierrc` and `server/.prettierrc`). VS Code formats on save when the Prettier extension is installed. To format or check every file in one package, run these from `client/` or `server/`:

```bash
npm run format
```

```bash
npm run format:check
```

### Testing

Both the server and the client have automated tests, run with [Vitest](https://vitest.dev). They never call a model: the LLM and the embeddings are replaced by fakes, so no Ollama, OpenAI key or money is needed.

#### Server

The server tests also use [supertest](https://github.com/ladjs/supertest), which sends requests to the Express app in memory.

| Kind | What it checks | Needs |
|---|---|---|
| **Unit** | Tool arguments from the model: invalid JSON, missing or wrong fields, unknown tools, extra keys dropped. Password hashing, session tokens and cookie parsing, document chunking, policy placeholders and value validation, the embedding dimension check | Nothing |
| **Agent loop** | `runAgent` against a scripted fake model: tool results are sent back, several tool calls in one reply, escalation tickets, tool errors, the cap on tool rounds, and the token-limit fallback | Nothing |
| **RAG retrieval** | The pgvector query, with hand-made vectors: the closest chunk comes first, results are ranked by similarity, the result limit, chunks without an embedding, an empty knowledge base | Test database |
| **Auth API** | Sign-up, login, logout and password reset through the real routes: httpOnly cookies, only token hashes stored, the same answer for a wrong password and an unknown email, expired sessions, one-time and expiring reset links, all sessions ended by a reset, two simultaneous resets with one link, and the rate limits | Test database |
| **Admin guard** | Reads are public. Every other method on any `/api/admin` path is refused without a session, including paths that don't exist yet | Test database |
| **Knowledge base** | Anyone can read the documents and only admins can edit them. A save replaces the text and its chunks together, a failed embedding leaves both unchanged, and nobody can sign up as an admin. Changing a policy value updates the public API and every document that uses it, or nothing at all, also when a document is saved at the same moment | Test database |
| **Products** | Anyone can list the products, in a fixed order and with exact prices. The agent's search by words, category and highest price, and what it returns when nothing matches | Test database |

The database tests empty their tables before each test, so they use their own database, `support_agent_test`, in the same Postgres container. Its settings are in `server/.env.test`, and the tests refuse to run against a database whose name doesn't end in `_test`. Create it once, with Postgres running:

```bash
docker compose exec db createdb -U postgres support_agent_test
```

```bash
cd server && DATABASE_URL=postgresql://postgres:postgres@localhost:5432/support_agent_test npx prisma migrate deploy
```

Run the second command again after every schema change. Then, from `server/`:

```bash
npm test
```

`npm run test:watch` runs the affected tests again on every save.

#### Client

The client tests run in [jsdom](https://github.com/jsdom/jsdom), a simulated browser, with [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/): components are found and used the way a visitor would, by their role, label or text. The API calls are replaced by fakes, so no server, database or browser is needed.

| Kind | What it checks |
|---|---|
| **Fetch helper and stores** | The shared `request` helper's errors and JSON handling. The chat store: sending messages, errors, restoring a saved conversation, the message limit. The auth store: login, sign-up, logout and password reset. The admin store: loading states, the ticket filter, and an admin action that runs after logging in, including when the session expired on the server |
| **Chat components** | Sending a message (Enter and the button, Shift+Enter for a new line, no blank messages, no second message while the assistant answers), the starter questions, the tool and ticket chips under a reply, and when the chat widget opens by itself (after 5 seconds on a wide screen, never on a phone or after the visitor closed it) |
| **Model replies** | Markdown from the model is rendered safely: HTML such as `<script>` or `<img onerror>` doesn't become elements, `javascript:` links lose their target, and links open in a new tab with `noopener` |
| **Admin** | A logged-out visitor resolves a ticket by logging in through the dialog, without a second click. Wrong passwords, closing the dialog, sign-up and forgot password. The password reset page with a valid, expired or missing link. The Knowledge page: no edit buttons for visitors and non-admins, and a draft that survives a failed save or an expired session, and changing a policy value. The Products page lists what the store sells, with nothing to edit |
| **Store page** | The hero, the policy strip and the FAQ show the policy values from the API, and leave the numbers out when it can't be reached. The product grid shows the products from the API, filters them by category, and says so when they can't be loaded |

From `client/`:

```bash
npm test
```

`npm run test:watch` works here too.

## Configuration

All settings live in `server/.env` (see [`.env.example`](server/.env.example)):

| Variable | Default | Purpose |
|---|---|---|
| `LLM_BASE_URL` | `http://localhost:11434/v1` | Any OpenAI-compatible endpoint |
| `LLM_API_KEY` | `ollama` | Ignored by Ollama; required by hosted providers |
| `LLM_MODEL` | `gpt-oss:20b` | Chat model (must support tool calling) |
| `EMBEDDING_MODEL` | `nomic-embed-text` | Embedding model |
| `EMBEDDING_DIMENSIONS` | `768` | Must match `vector(...)` in the Prisma schema |
| `AGENT_MAX_TOOL_ROUNDS` | `5` | Upper bound on tool-calling rounds per reply |
| `LLM_MAX_OUTPUT_TOKENS` | `2000` | Output tokens per model call, reasoning included. Enforced by OpenAI; Ollama ignores it |
| `AGENT_HISTORY_LIMIT` | `20` | Messages of history sent to the model |
| `CHAT_DAILY_LIMIT` | `20` | Messages each visitor IP can send per window (HTTP 429 after that) |
| `CHAT_LIMIT_WINDOW_HOURS` | `24` | Length of that window, counted from the visitor's first message |
| `CHAT_MAX_MESSAGE_CHARS` | `1000` | Longest message accepted; the chat input stops at the same length |
| `APP_URL` | `http://localhost:5173` | Public address of the client. Password reset links point here; an `https://` URL makes the session cookie Secure |
| `RESEND_API_KEY` | (empty) | Sends password reset emails through Resend. Empty: the email is printed in the server console instead |
| `EMAIL_FROM` | (none) | Sender of those emails, on a domain verified in Resend. Required when `RESEND_API_KEY` is set |

### Using OpenAI instead of Ollama

Ollama stays the default. To use OpenAI (for example on a server without a GPU), set these in `server/.env`:

```bash
LLM_BASE_URL=https://api.openai.com/v1
LLM_API_KEY=sk-...                      # key from a project used only for this app
LLM_MODEL=gpt-4.1-mini
EMBEDDING_MODEL=text-embedding-3-small  # asked for 768 dimensions, so vector(768) stays
```

Then run `npm run ingest` again: vectors from different embedding models can't be compared. Before creating the key, set a monthly hard spend limit on the OpenAI project. When it is reached, the chat tells visitors the demo is out of budget instead of showing an error.

To switch back to Ollama, restore the Ollama values and run `npm run ingest` again. Each switch needs a new ingest: a mismatch doesn't raise an error, the knowledge-base search just returns the wrong chunks.

## Deployment

The live demo runs on a single AWS EC2 instance, with the models on the OpenAI API:

```mermaid
flowchart LR
    V["Visitor's browser"] -- "HTTPS" --> C
    subgraph EC2["AWS EC2 instance"]
        C["Caddy<br/>(HTTPS, reverse proxy)"] --> P["pm2<br/>Express API + built React client"]
        P --> DB[("PostgreSQL + pgvector<br/>(Docker Compose)")]
    end
    P -- "chat + embeddings" --> O["OpenAI API"]
```

- **AWS EC2:** one small Linux instance runs the whole app. It needs no GPU, because the models run on the OpenAI API.
- **Caddy:** serves the domain over HTTPS with automatic certificates and forwards requests to the app.
- **pm2:** keeps the API and the client running and restarts them if they crash.
- **PostgreSQL + pgvector in Docker:** the same `docker-compose.yml` as in local development. Schema changes are applied with `prisma migrate deploy`.
- **Auth settings:** `APP_URL=https://ai-support-agent.antonioflores.me`, so reset links point at the live site and the session cookie is HTTPS-only, plus a Resend API key used only by this app.
- **Cost and abuse controls:** a hard monthly spend limit on the OpenAI project, a cap on output tokens per model call, and 20 messages per visitor IP a day. Express trusts the proxy on the same machine, so the limit counts the real visitor IP behind Caddy.
- **Deploys are manual for now:** `git pull`, `npm ci`, `prisma migrate deploy`, `prisma generate`, build the client, `pm2 restart`. New environment variables go into the server's `server/.env` before the restart. A new database, or one from before documents moved into Postgres, also needs `prisma db seed` and `npm run ingest` once after the migration: until then the agent can't answer policy questions. A database from before products moved into Postgres needs `prisma db seed` once too, or the store page has no products to show.

## Project structure

```
├── client/                  React app: storefront with chat widget, full-page chat, admin panel
│   ├── public/              Static files, including the product images (images/products/)
│   └── src/
│       ├── pages/           Route-level pages, by feature (landing/, chat/, admin/)
│       ├── components/      Components, by feature (landing/, chat/, admin/, shared/)
│       ├── store/           Zustand stores (storefront, chat, admin, auth)
│       ├── api/             Typed API clients and the shared fetch helper
│       ├── icons/           Hand-drawn SVG icons
│       ├── utils/           Formatting helpers
│       └── test/            Test setup and helpers
├── server/                  Express API
│   ├── prisma/              Schema, migrations, seed data
│   └── src/
│       ├── agent/           Agent loop, system prompt, tool definitions
│       ├── auth/            Password hashing, sessions, the requireAuth and requireAdmin middleware
│       ├── email/           Email sending (Resend, or the console locally)
│       ├── knowledge/       Policy values, and saving documents together with their embeddings
│       ├── tools/           Tool implementations
│       ├── llm/             OpenAI-compatible client, embeddings
│       ├── routes/          HTTP endpoints
│       ├── scripts/         Knowledge-base ingestion and chunking
│       └── test/            Test helpers: database reset, test-database guard
└── docker-compose.yml       PostgreSQL + pgvector
```

## Roadmap

- [ ] Stream responses token by token (Server-Sent Events)
- [x] Automated server tests: tool-argument validation, the agent loop against a fake model, the RAG retrieval query, sign-up, login, logout, password reset and the admin auth guard
- [x] Automated client tests: the fetch helper, the chat, auth and admin stores, and the chat, login and password reset components
- [ ] Model behavior evals, run on demand against the real model (Ollama or OpenAI) and reported as scores, apart from `npm test`:
  - [ ] Tool choice: a fixed set of questions, each with the tool the agent should call (or none), and the arguments it should pass
  - [ ] Retrieval quality: questions with the help-center document that should come back, scored by how often it is in the top results with the real embedding model
  - [ ] Answer quality: replies use the retrieved facts and the order data without inventing any, checked by rules and by a model acting as a judge
  - [ ] Scope and safety: off-topic requests are declined, requests for a person open a ticket, and instructions hidden in a message don't change the agent's behavior
  - [ ] Comparison report: the same evals on both providers and before and after a prompt change, to see whether a change helped
- [ ] Persist tool calls for observability and a conversation inspector
- [ ] Hybrid search (vector + full-text) and an HNSW index
- [x] Authentication for the admin panel: sign-up, login, logout and password reset by email
- [ ] Per-customer order access in the chat
- [x] Knowledge base in the database: public to read, edited by admins in the admin panel, re-embedded on save
- [x] Policy numbers stored once, shared by the store page and the agent's documents
- [x] Products in the database, shown on the store page and in the admin panel
- [x] A product search tool, so the agent can answer questions about products and prices
- [ ] More roles: separate demo accounts from real staff for tickets too (only the knowledge base is admin-only today)
- [ ] Human agents replying to customers from the admin panel
- [x] Deploy the public demo on a small server, using the OpenAI API
- [ ] CI/CD with GitHub Actions: type-check and build on every push, deploy from `main`

## Author

**Antonio Flores** · Software Engineer & AI Engineer
[LinkedIn](https://www.linkedin.com/in/antoniocodemaster/)
