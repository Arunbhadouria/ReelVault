# ReelVault V2 — Future AI Engineering & Architecture Decisions

**Document:** Future Architecture & Feature Decisions (V2)  
**Project:** ReelVault  
**Status:** Deferred to V2 (After V1 Core, Search, ZIP Import & Mobile Launch)

---

## 1. Why Defer AI Features to V2?

In V1, ReelVault focuses on rock-solid full-stack fundamentals: relational data modeling, authentication security, idempotent APIs, rule-based rediscovery, background job queues, and bulk imports.

Deferring AI features to V2 avoids premature complexity while giving ReelVault a clean upgrade path into **applied AI Engineering** without rewriting the backend monolith.

---

## 2. Planned V2 AI Capabilities

### 2.1 Hybrid Search (Keyword + Semantic Vector Search)

**Problem in V1:** Keyword search (`ILIKE` / SQL `LIKE`) only finds exact word matches. Searching `"high protein dinner"` will not match a saved Reel captioned `"15-min garlic butter chicken"` if the words `"protein"` and `"dinner"` do not appear literally.

**V2 Decision:** Combine keyword matching and semantic vector similarity using **PostgreSQL + `pgvector`**:

1. **Vector Storage inside PostgreSQL:**
   - Upgrade Docker Postgres image from `postgres:18-alpine` to `pgvector/pgvector:pg18`.
   - Store a vector embedding (`vector(768)` or model-specific dimension) per Reel in a dedicated `ReelEmbedding` table (linked 1:1 with `Reel`, `onDelete: Cascade`), indexed with an **HNSW** cosine-distance index (`vector_cosine_ops`) and filtered by `userId`.
   - Storing vectors in Postgres avoids operating a separate vector database and lets us join metadata (`status`, `categoryId`, `userId`) inside a single ACID transaction.
2. **Hybrid Retrieval + Reciprocal Rank Fusion (RRF):**
   - Run **Keyword Search** (exact words/shortcodes in captions & private notes) + **Vector Search** (meaning similarity via `<=>` cosine distance) in parallel.
   - Merge both ranked lists with **Reciprocal Rank Fusion (RRF)** so both exact matches and conceptual matches surface accurately.

---

### 2.2 Asynchronous Embedding Pipeline (BullMQ + Redis)

**Problem:** Calling external embedding APIs during `POST /reels` or `POST /reels/:reelId/notes` adds 300ms–1000ms of latency and makes saving Reels fail if an AI provider is temporarily down.

**V2 Decision:** Reuse the existing **BullMQ + Redis** infrastructure:
- When a Reel is saved/updated or a Note is added/edited/deleted, enqueue an `"index-reel-embedding"` job.
- The worker compiles a normalized text document for that Reel (`Caption + Categories + Collections + Private Notes`), calls `AiProvider.embedText(...)`, and upserts the vector in `ReelEmbedding`.
- Saving content remains fast (`<50ms`) and resilient with automatic exponential-backoff retries.

---

### 2.3 "Ask Your Vault" — Conversational RAG Bot

**Endpoint Concept:** `POST /api/v1/vault/ask`

**How Retrieval-Augmented Generation (RAG) Will Work:**
1. **Query Embedding & Multi-Tenant Retrieval:**
   - Convert the user's natural-language question (e.g., *"What quick pasta ideas or backend interview tips did I save?"*) into an embedding.
   - Retrieve the top-$K$ (e.g., 5) matching Reels **strictly filtered by `userId`** before constructing any LLM prompt.
   - *Security invariant:* Never retrieve across tenants; User A's private notes must never enter User B's prompt context.
2. **Grounded Generation with Citations:**
   - Pass only the retrieved Reel captions, notes, categories, and URLs to an LLM with strict grounding instructions:
     - Answer **only** using the provided saved Reels.
     - Return structured citations (`reelId`, `url`, `reason`) so the user can tap directly to the source Reel.
     - Explicitly say when nothing relevant is saved (hallucination mitigation).

---

### 2.4 AI Auto-Categorization & Smart Tag Suggestions

*Aligns with Section 3.3 of `project_decisions.md` ("Category suggestions can be generated from available metadata. Users can accept, modify, or reject suggestions.")*

**V2 Decision:**
- During the background indexing job when a Reel is first saved (with a caption), optionally invoke the LLM using **Structured Outputs (JSON Schema)** passing the user's existing category list.
- Store suggested categories as non-destructive **suggestions** (not forced assignments) so the Android app can present a lightweight confirmation chip list (`Accept` / `Edit` / `Dismiss`).

---

### 2.5 Silent Background Share + AI Content Extraction

**Problem:** Tapping `Share -> ReelVault` mid-scroll currently opens a full modal, interrupting Instagram browsing—and many Reels have vague or missing captions, leaving nothing useful to classify or search.

**V2 Decision:**
1. **Silent Android Share:** Save the Reel URL in the background with a short `"Saved to ReelVault"` Android toast so the user stays in Instagram. Review and reminder scheduling happen later when the user opens the app intentionally.
2. **Background Extraction Pipeline (BullMQ):**
   - Check extracted caption/embed text first (fast & low-cost).
   - When media is accessible and captions are vague, extract spoken words + on-screen video text via external multimodal APIs (never running heavy local Whisper/`ffmpeg` on the `908 MiB` EC2 server).
   - Generate a clean auto-caption, short key takeaways, and category suggestions—failing open safely (`NEEDS_CONTEXT`) if Instagram blocks scraping, never guessing.

---

## 3. Model Provider Abstraction & Engineering Practices

To avoid vendor lock-in and keep local development free for learning:

1. **Swappable `AiProvider` Interface:**
   - Define `embedText(text: string): Promise<number[]>` and `generateStructuredResponse(...)`.
   - Planned adapters:
     - **Google Gemini API** (`gemini-embedding-001` + `gemini-2.5-flash`) — lightweight, generous free tier for student/dev usage.
     - **Ollama** (`nomic-embed-text` + `llama3.2` / `qwen2.5`) — 100% local offline execution.
2. **Evaluation Before Shipping V2:**
   - Build a small golden dataset of sample Reels + Queries in `vitest` to measure **Retrieval Recall@5** (did the right Reel land in the top 5?) and **Citation Faithfulness** (did the bot cite valid retrieved `reelId`s without inventing answers?).

---

## 4. V1 Pre-Requisites (Completed)

- [x] V1 Keyword Search (`GET /api/v1/reels?q=...` across captions, notes, categories, and URLs + Library search bar)
- [x] V1 Automated Tests (`vitest` — 9/9 passing across unit, auth, and reels/privacy suites)
- [x] V1 Mobile App Core Integration (+ Live AWS EC2 & EAS `.apk`)
- [~] V1 Bulk Instagram ZIP Import *(skipped for V1 in favor of Android `Share -> ReelVault`)*
