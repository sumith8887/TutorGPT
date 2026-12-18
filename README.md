# TutorGPT: AI-Powered LMS with a Personalized RAG Tutor

**TutorGPT** is an integrated Learning Management System (LMS) tailored for **NPTEL** and **SWAYAM** course materials, combining React + TypeScript + Supabase with a Python FastAPI Retrieval-Augmented Generation (RAG) Tutor microservice.

---

## Key Features

- **Student Learning Portal**:
  - **Interactive Dashboard**: Real-time enrollment count, completed lessons, quiz accuracy, learning streak, recent activity, upcoming assignment deadlines, and personalized recommendations.
  - **NPTEL & SWAYAM Course Catalog**: Search and filter by provider, category, and level; course enrollment; expandable modules; video lessons, markdown notes, and searchable lecture transcripts.
  - **Adaptive Quiz Engine**: Instructions screen, countdown timer with auto-submit, question navigation, duplicate-submit protection, detailed answer explanations, topic mastery updates, and weak-topic identification.
  - **Coding Practice**: Multi-language editor (`python`, `javascript`, `cpp`), sample test cases, submission history, and isolated external sandbox execution proxy (`/api/code/execute`).
  - **Assignments**: Assignment details, text + file upload submissions (`assignment-submissions` storage bucket), grading status, and instructor feedback.
  - **Progress & Personalization**: Course completion rates, 14-day study activity chart, topic performance breakdown, weak topics, and synthesized study recommendations.

- **Admin Management Portal**:
  - **Course & Curriculum Management**: Create, edit, publish/unpublish, and delete courses, modules, lessons, and learning resources.
  - **Document Upload & RAG Ingestion**: Upload PDF, TXT, or Markdown notes (or paste transcripts) for text cleaning, SHA-256 duplicate detection, chunking, embedding, and persistent `pgvector` storage.
  - **NPTEL/SWAYAM Importer**: Register official course URLs, provider metadata, and initial lecture transcripts.
  - **Student Directory & Analytics**: Live platform metrics, student roster, and cohort weak-topic distribution.

- **Context-Aware AI Tutor (`AskTutorButton` & `TutorChat`)**:
  - Fixed bottom-right drawer accessible across all student learning pages without navigating away.
  - Extracts active context (course, module, lesson, quiz question, coding problem + user code, or weak topics).
  - Enforces pedagogical quiz hints without revealing exact answers, renders source citations (with page numbers when available), and persists conversation history in Supabase.

---

## Architecture & Technology Stack

- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React, React Router v6, `@supabase/supabase-js`.
- **Database, Auth & Storage (`supabase/`)**: PostgreSQL with `pgvector`, Supabase Auth (JWT), Row Level Security (RLS), privilege-escalation triggers, and Storage buckets (`course-resources`, `course-documents`, `assignment-submissions`, `avatars`).
- **Python RAG Microservice (`rag/`)**: FastAPI, Uvicorn, `pypdf`, `httpx`, configurable LLM (`openai`, `groq`, `gemini`, `anthropic`, or explicit `local` dev fallback) and embeddings (`openai`, `gemini`, or `local` dev fallback), plus secure external sandbox proxy (`piston` / `judge0`).
- **Containerization**: Docker & Docker Compose (`docker-compose.yml`).

---

## Environment Configuration

### 1. Frontend (`frontend/.env.local`)

```env
# Data Source Switch ('mock' or 'supabase')
VITE_DATA_SOURCE=supabase

# Supabase Public Credentials
VITE_SUPABASE_URL=https://mghyplmegrmpkuslxyqw.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key_here

# Python RAG Service API Endpoint
VITE_RAG_SERVICE_URL=http://localhost:8000
```

### 2. Python RAG Backend (`rag/.env`)

Copy `rag/.env.example` to `rag/.env` (never commit secrets or expose `SUPABASE_SERVICE_ROLE_KEY` or `LLM_API_KEY` to the browser):

```env
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
SUPABASE_URL=https://mghyplmegrmpkuslxyqw.supabase.co
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here
VECTOR_STORE_BACKEND=auto
LLM_PROVIDER=openai
LLM_MODEL=gpt-4o-mini
LLM_API_KEY=your_llm_api_key_here
EMBEDDING_PROVIDER=openai
EMBEDDING_MODEL=text-embedding-3-small
CODE_EXECUTION_PROVIDER=none
CODE_EXECUTION_API_URL=
```

---

## Database Migrations & Supabase Setup

All SQL migrations are under `supabase/migrations/`:

1. `20260918000000_initial_schema.sql` — Core LMS tables.
2. `20260918000001_rls_policies.sql` — Row Level Security policies and `is_admin()`.
3. `20260918000002_user_trigger.sql` — Secure profile creation trigger on `auth.users` insert (forces `student` role).
4. `20260918000003_rag_and_analytics_schema.sql` — `pgvector` extension, `documents`, `document_chunks`, `ingestion_jobs`, `student_topic_performance`, `recommendations`, and `match_document_chunks` RPC.
5. `20260918000004_storage_setup.sql` — Storage buckets and object policies.
6. `20260918000005_complete_schema_and_security.sql` — Adds `course_providers`, `videos`, `quiz_answers`, `coding_problems`, `coding_submissions`, `student_activity`, HNSW vector index, and role-escalation protection trigger.

**Migration Instructions**:
1. Take a database backup / snapshot in the Supabase Dashboard before applying changes to an existing database.
2. Execute `supabase/migrations/*.sql` in ascending filename order in the Supabase SQL Editor (or via `supabase db push` if linked with Supabase CLI).
3. Optionally execute `supabase/seed/seed.sql` on a fresh database to populate sample NPTEL & SWAYAM courses, lessons, quizzes, assignments, and coding problems.
4. Promote an admin account manually in SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@example.com';
   ```

---

## Running Locally

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Python RAG Service
```bash
cd rag
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Docker Compose
```bash
docker-compose up --build
```

---

## Testing & Verification

- **Frontend Build & Type Check**: `cd frontend && npm run build`
- **Frontend Lint**: `cd frontend && npm run lint`
- **Python Syntax & API Tests**: `cd rag && python test_api.py`

---

## Known Limitations & External Configuration

- **Remote Supabase Migrations**: Applying SQL migrations requires Supabase Dashboard SQL Editor access or a Supabase CLI session/service credentials.
- **Generative LLM & Embeddings**: Set `LLM_PROVIDER` + `LLM_API_KEY` and `EMBEDDING_PROVIDER` in `rag/.env` for live model generation; otherwise the backend explicitly uses `local_dev_fallback`.
- **Code Execution Sandbox**: Arbitrary student code is never executed on the main application server. Configure `CODE_EXECUTION_PROVIDER` (`piston` or `judge0`) and `CODE_EXECUTION_API_URL` in `rag/.env`; otherwise `/api/code/execute` returns HTTP `503` reporting the configuration requirement.
