-- TutorGPT Schema Migration: RAG Vector Search & Analytics Entities
-- File: supabase/migrations/20260918000003_rag_and_analytics_schema.sql

-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- ==========================================
-- 2. DOCUMENTS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    module_id UUID REFERENCES public.modules(id) ON DELETE SET NULL,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    file_path TEXT,
    file_type TEXT NOT NULL DEFAULT 'PDF',
    provider TEXT NOT NULL DEFAULT 'NPTEL',
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 3. DOCUMENT CHUNKS TABLE (with pgvector)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    module_id UUID REFERENCES public.modules(id) ON DELETE SET NULL,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    chunk_index INT NOT NULL DEFAULT 0,
    embedding vector(384),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 4. INGESTION JOBS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.ingestion_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
    error_message TEXT,
    chunks_created INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 5. STUDENT TOPIC PERFORMANCE TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.student_topic_performance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    topic_tag TEXT NOT NULL,
    accuracy_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
    attempts_count INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_user_course_topic UNIQUE (user_id, course_id, topic_tag)
);

-- ==========================================
-- 6. RECOMMENDATIONS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    reason TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- INDEXES FOR RETRIEVAL & FILTERING
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_document_chunks_course_id ON public.document_chunks(course_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_lesson_id ON public.document_chunks(lesson_id);
CREATE INDEX IF NOT EXISTS idx_student_topic_performance_user_id ON public.student_topic_performance(user_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_user_id ON public.recommendations(user_id);

-- ==========================================
-- RLS POLICIES FOR NEW TABLES
-- ==========================================
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingestion_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_topic_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;

-- Documents RLS
CREATE POLICY "Documents viewable by authenticated users"
    ON public.documents FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Admins can manage documents"
    ON public.documents FOR ALL
    TO authenticated
    USING (public.is_admin());

-- Document Chunks RLS
CREATE POLICY "Chunks viewable by authenticated users"
    ON public.document_chunks FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Admins can manage chunks"
    ON public.document_chunks FOR ALL
    TO authenticated
    USING (public.is_admin());

-- Ingestion Jobs RLS
CREATE POLICY "Admins can view and manage ingestion jobs"
    ON public.ingestion_jobs FOR ALL
    TO authenticated
    USING (public.is_admin());

-- Student Topic Performance RLS
CREATE POLICY "Users view own topic performance"
    ON public.student_topic_performance FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users update own topic performance"
    ON public.student_topic_performance FOR ALL
    TO authenticated
    USING (auth.uid() = user_id);

-- Recommendations RLS
CREATE POLICY "Users view own recommendations"
    ON public.recommendations FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users update own recommendations"
    ON public.recommendations FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id);

-- ==========================================
-- VECTOR SIMILARITY SEARCH FUNCTION
-- ==========================================
CREATE OR REPLACE FUNCTION match_document_chunks(
    query_embedding vector(384),
    match_threshold float DEFAULT 0.2,
    match_count int DEFAULT 5,
    filter_course_id uuid DEFAULT NULL,
    filter_lesson_id uuid DEFAULT NULL
)
RETURNS TABLE (
    id uuid,
    document_id uuid,
    course_id uuid,
    module_id uuid,
    lesson_id uuid,
    content text,
    chunk_index int,
    metadata jsonb,
    similarity float
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT
        dc.id,
        dc.document_id,
        dc.course_id,
        dc.module_id,
        dc.lesson_id,
        dc.content,
        dc.chunk_index,
        dc.metadata,
        1 - (dc.embedding <=> query_embedding) AS similarity
    FROM public.document_chunks dc
    WHERE (1 - (dc.embedding <=> query_embedding)) > match_threshold
      AND (filter_course_id IS NULL OR dc.course_id = filter_course_id)
      AND (filter_lesson_id IS NULL OR dc.lesson_id = filter_lesson_id)
    ORDER BY dc.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;
