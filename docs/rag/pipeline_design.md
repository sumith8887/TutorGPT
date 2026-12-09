# RAG Pipeline Design & Strategy - TutorGPT

Detailed breakdown of the Retrieval-Augmented Generation (RAG) pipeline designed for processing NPTEL and SWAYAM course transcripts.

---

## Ingestion & Vector Indexing Workflow

1. **Extraction**:
   - Course transcripts are extracted from `lessons.transcript_text` in Supabase or raw files in `data/transcripts/`.
   - Downloadable PDF lecture notes in `data/documents/` are parsed using `pypdf`.

2. **Chunking (`ingestion/chunker.py`)**:
   - Text is split into overlapping chunks (400 characters per chunk with an 80 character overlap).
   - Metadata is attached to every chunk: `course_id`, `lesson_id`, `provider` (NPTEL/SWAYAM), and `lesson_title`.

3. **Embedding & Cosine Similarity (`vector_store/index_manager.py`)**:
   - Computes normalized term-frequency vectors with logarithmic scaling.
   - Performs top-$K$ cosine similarity match against user query $Q$:
     $$\text{Cosine Similarity}(Q, D_i) = \frac{Q \cdot D_i}{\|Q\| \|D_i\|}$$
   - Filters candidate chunks by active `course_id` and `lesson_id`.

4. **Pedagogical Prompt Strategy (`services/rag_service.py`)**:
   - **Quiz Hint Mode**: Provides guiding intuition and formulas without revealing exact multiple-choice answers.
   - **Lesson / Video Mode**: Summarizes key concepts and cites NPTEL lecture timestamps.
   - **Coding Practice Mode**: Explains code syntax, array dimensions, and debugging techniques.
