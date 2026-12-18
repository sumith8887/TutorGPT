# TutorGPT Quickstart & Local Setup Guide

Follow this guide to set up and run **TutorGPT** locally or with Docker Compose.

---

## Prerequisites

- **Node.js**: v18.0.0+
- **npm**: v9.0.0+
- **Python**: v3.10+
- **Supabase Project** (required for `VITE_DATA_SOURCE=supabase`)

---

## 1. Configure Environment Variables

- **Frontend**: Create `frontend/.env.local` with `VITE_DATA_SOURCE`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_RAG_SERVICE_URL`.
- **Backend**: Copy `rag/.env.example` to `rag/.env` and set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `LLM_PROVIDER`, `LLM_API_KEY`, `EMBEDDING_PROVIDER`, and optional `CODE_EXECUTION_PROVIDER` / `CODE_EXECUTION_API_URL`.

## 2. Apply Supabase Migrations & Seed Data

In the Supabase SQL Editor (after backing up any existing database):
1. Run `supabase/migrations/20260918000000_initial_schema.sql` through `20260918000005_complete_schema_and_security.sql` in order.
2. Optionally run `supabase/seed/seed.sql` to populate sample courses, modules, lessons, quizzes, assignments, coding problems, and resources.

## 3. Standalone Development Run

### Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```

### Python RAG Service (`rag/`)
```bash
cd rag
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## 4. Docker Compose Run

```bash
docker-compose up --build
```

- **Frontend UI**: `http://localhost:5173`
- **Python RAG API**: `http://localhost:8000`
- **API Docs**: `http://localhost:8000/docs`
