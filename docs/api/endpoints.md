# API Endpoints Specification - TutorGPT

REST endpoints exposed by the **Python RAG Microservice** (`http://localhost:8000`).

---

## Authentication & Authorization

- All `/api/tutor/*`, `/api/rag/chat`, `/api/ingestion/*`, and `/api/code/execute` endpoints require a valid Supabase JWT in the `Authorization: Bearer <token>` header.
- `/api/ingestion/*` endpoints additionally require the authenticated user's `public.profiles.role` to be `'admin'` (`403 Forbidden` otherwise).

---

## 1. Health Check
- **Endpoints**: `GET /health`, `GET /api/rag/health`
- **Auth**: Public
- **Response**:
```json
{
  "service": "TutorGPT Python RAG Service",
  "status": "online",
  "vector_store": {
    "backend": "pgvector",
    "total_chunks": 12,
    "embedding_provider": "openai",
    "status": "ready"
  },
  "llm_provider": "openai",
  "code_execution_configured": false,
  "api_version": "2.0.0"
}
```

## 2. Context-Aware Tutor Chat
- **Endpoints**: `POST /api/tutor/chat`, `POST /api/rag/chat`
- **Auth**: Authenticated Student or Admin
- **Request**:
```json
{
  "message": "What happens if learning rate alpha is too large?",
  "conversation_id": "optional-uuid",
  "context": {
    "contentType": "quiz",
    "courseId": "11111111-1111-1111-1111-111111111111",
    "lessonId": "b1111111-1111-1111-1111-111111111111",
    "questionText": "What happens to gradient descent if alpha is set too large?"
  }
}
```
- **Response**:
```json
{
  "answer": "...",
  "citations": [
    {
      "id": "chunk-uuid",
      "source": "NPTEL",
      "title": "Gradient Descent Optimization Algorithm",
      "document_id": "doc-uuid",
      "page_number": 1,
      "chunk_index": 0,
      "score": 0.8924
    }
  ],
  "suggested_prompts": ["..."],
  "conversation_id": "conv-uuid",
  "retrieval_status": "matched",
  "llm_provider": "openai",
  "vector_backend": "pgvector"
}
```

## 3. Conversation History
- `GET /api/tutor/conversations` — List authenticated user's tutor conversations.
- `GET /api/tutor/conversations/{conversation_id}/messages` — Retrieve ordered messages for a conversation owned by the caller.

## 4. Document Ingestion (Admin Only)
- `POST /api/ingestion/documents` — Ingest JSON `title`, `course_id`, optional `module_id`/`lesson_id`, `provider`, and `content_text`.
- `POST /api/ingestion/upload` — Multipart form upload (`file` `.pdf`/`.txt`/`.md`, `title`, `course_id`, optional `module_id`/`lesson_id`, `provider`).
- `GET /api/ingestion/documents` — List indexed documents and job statuses.
- `GET /api/ingestion/jobs/{job_id}` — Check a specific ingestion job status.

## 5. Secure Code Execution Proxy
- `POST /api/code/execute` — Proxies `{ problem_id, language, source_code, test_cases }` to configured external sandbox (`CODE_EXECUTION_PROVIDER`). Returns `503` if no sandbox provider is configured.
