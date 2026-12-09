# Database Architecture & PostgreSQL pgvector Schema

TutorGPT utilizes Supabase PostgreSQL with the `pgvector` extension for storing course data, student progress, quiz attempts, assignments, and RAG document embeddings.

## Planned Tables Overview (21 Entities)

1. `course_providers` - NPTEL, SWAYAM institution records.
2. `courses` - High-level course metadata, titles, instructors, levels.
3. `modules` - Weekly syllabus module structure.
4. `lessons` - Video lectures, reading notes, and quiz links.
5. `videos` - YouTube video IDs, duration, and stream links.
6. `resources` - Downloadable PDFs, slides, and cheat sheets.
7. `quizzes` - Checkpoint quiz titles and time limits.
8. `questions` - Multiple-choice questions, option JSON, explanations, topic tags.
9. `quiz_attempts` - Student quiz scores, time taken, passed status.
10. `quiz_answers` - Detailed question-by-question student responses.
11. `assignments` - Homework assignments, due dates, max points.
12. `coding_problems` - Programming challenges, starter templates, test cases.
13. `enrollments` - Student-course enrollment records and overall progress %.
14. `lesson_progress` - Per-lesson completion status and watch duration.
15. `course_progress` - Aggregate completion stats per course.
16. `student_activity` - Daily study history (hours spent, lessons completed).
17. `student_topic_performance` - Identified accuracy percentages per topic tag.
18. `recommendations` - AI-generated revision recommendations.
19. `tutor_conversations` - RAG Chat session threads.
20. `tutor_messages` - Chat message history, hints, and context snapshots.
21. `document_chunks` - RAG vector store table with `pgvector` embeddings.

---

## Vector Store Table (`document_chunks`)

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE public.document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    module_id UUID REFERENCES public.modules(id) ON DELETE SET NULL,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    chunk_index INT NOT NULL,
    embedding vector(1536), -- 1536 dimensions for OpenAI text-embedding-3-small or open-source models
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- HNSW Vector Index for Fast Cosine Similarity Search
CREATE INDEX idx_document_chunks_embedding 
ON public.document_chunks 
USING hnsw (embedding vector_cosine_ops);
```
