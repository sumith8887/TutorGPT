# RAG Pipeline Design & Strategy - TutorGPT

Breakdown of the Retrieval-Augmented Generation (RAG) pipeline in `rag/`.

---

## 1. Document Ingestion (`ingestion/extractor.py`, `ingestion/chunker.py`)

1. **Validation & Extraction**:
   - Validates file extension (`.pdf`, `.txt`, `.md`, `.markdown`), non-empty payload, and max upload size (`MAX_UPLOAD_SIZE_MB`).
   - Extracts PDF text page-by-page using `pypdf`, preserving `page_number`.
2. **Cleaning & Deduplication**:
   - Strips null/control characters and normalizes whitespace (`clean_extracted_text`).
   - Computes SHA-256 `content_hash` to skip duplicate documents within the same course.
3. **Chunking**:
   - Sliding-window chunker (`CHUNK_SIZE=400`, `CHUNK_OVERLAP=80`) preserving word boundaries and metadata: `document_id`, `course_id`, `module_id`, `lesson_id`, `provider`, `document_title`, `page_number`, `chunk_index`.

## 2. Embeddings & Persistent Vector Store (`services/embedding_provider.py`, `vector_store/index_manager.py`)

- Produces 384-dimensional L2-normalized vectors compatible with `document_chunks.embedding vector(384)`.
- Supports `openai` (`text-embedding-3-small`), `gemini` (`text-embedding-004`), or explicit `local` deterministic hashing fallback.
- Primary persistence uses Supabase PostgreSQL `pgvector` via `match_document_chunks` RPC with course/lesson filtering and fallback relaxation; in-memory TF-IDF is available only when explicitly configured for offline development (`VECTOR_STORE_BACKEND=memory`).

## 3. Retrieval & Pedagogical Synthesis (`services/rag_service.py`, `services/llm_provider.py`)

1. **Verify JWT** against Supabase Auth `/auth/v1/user`.
2. **Context-enriched retrieval** combining student query with active `questionText`, `problemTitle`, or `topic`.
3. **LLM synthesis** (`openai`, `groq`, `gemini`, `anthropic`, or `local` dev fallback) with timeout & retry handling.
4. **Honest citations**: Only actual retrieved chunks are returned as citations. If no chunks match, `citations` is empty and the assistant discloses the lack of indexed material rather than fabricating references.
5. **Quiz Hint Mode**: System prompt and fallback logic forbid revealing the exact answer option during quizzes.
6. **Persistence**: Conversations and messages (including citations and suggested prompts) are stored in `tutor_conversations` and `tutor_messages`.
