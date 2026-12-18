# TutorGPT Python RAG Microservice

FastAPI backend providing Supabase JWT verification, PDF/TXT/Markdown document ingestion, 384-d embeddings, Supabase `pgvector` retrieval, LLM synthesis, and an external code sandbox proxy.

## Actual Modules

- `main.py` — FastAPI routes, Supabase JWT auth (`get_current_user`), admin RBAC (`require_admin_user`), rate limiting, and explicit CORS.
- `config.py` — Server-side environment configuration (`rag/.env`).
- `ingestion/extractor.py` — File validation, PDF/TXT/MD text extraction (`pypdf`), whitespace cleaning, and SHA-256 content hashing.
- `ingestion/chunker.py` — Sliding-window text chunker preserving page numbers and chunk indices.
- `services/embedding_provider.py` — 384-d L2-normalized embeddings (`openai`, `gemini`, or `local` dev fallback).
- `services/supabase_client.py` — HTTP client for Supabase GoTrue verification, PostgREST persistence, and `match_document_chunks` RPC.
- `vector_store/index_manager.py` — Primary Supabase `pgvector` store with explicit in-memory TF-IDF development fallback.
- `services/llm_provider.py` — Configurable LLM synthesis (`openai`, `groq`, `gemini`, `anthropic`, or `local` dev fallback) with retries, timeouts, and quiz hint enforcement.
- `services/rag_service.py` — End-to-end RAG orchestration and honest source citation formatting.
- `services/code_executor.py` — Isolated external code execution sandbox proxy (`piston` / `judge0`; returns `503` if unconfigured).
- `test_api.py` — Automated FastAPI test suite.

## Running & Testing

```bash
pip install -r requirements.txt
python test_api.py
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
