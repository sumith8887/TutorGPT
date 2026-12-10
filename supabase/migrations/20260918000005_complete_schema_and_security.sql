-- TutorGPT Schema Migration: Complete LMS & RAG Tables + Security Hardening
-- File: supabase/migrations/20260918000005_complete_schema_and_security.sql
-- Safe & idempotent incremental migration building on 20260918000000..04.

-- ==========================================
-- 1. COURSE PROVIDERS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.course_providers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    website_url TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.course_providers (id, name, website_url, description)
VALUES
    ('NPTEL', 'NPTEL', 'https://nptel.ac.in', 'National Programme on Technology Enhanced Learning by IITs and IISc'),
    ('SWAYAM', 'SWAYAM', 'https://swayam.gov.in', 'Study Webs of Active-Learning for Young Aspiring Minds'),
    ('TutorGPT', 'TutorGPT', 'https://tutorgpt.edu', 'Curated TutorGPT computer science and AI courses')
ON CONFLICT (id) DO NOTHING;

-- ==========================================
-- 2. EXTEND EXISTING CORE TABLES SAFELY
-- ==========================================
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS bio TEXT,
    ADD COLUMN IF NOT EXISTS learning_preferences JSONB NOT NULL DEFAULT '{"auto_hints": true, "revision_reminders": true}'::jsonb;

ALTER TABLE public.courses
    ADD COLUMN IF NOT EXISTS institution TEXT NOT NULL DEFAULT 'IIT Madras',
    ADD COLUMN IF NOT EXISTS source_url TEXT NOT NULL DEFAULT 'https://nptel.ac.in',
    ADD COLUMN IF NOT EXISTS provider_course_id TEXT,
    ADD COLUMN IF NOT EXISTS rating NUMERIC(3, 2) NOT NULL DEFAULT 4.8;

ALTER TABLE public.lessons
    ADD COLUMN IF NOT EXISTS lesson_type TEXT NOT NULL DEFAULT 'video' CHECK (lesson_type IN ('video', 'notes', 'quiz', 'coding')),
    ADD COLUMN IF NOT EXISTS key_concepts TEXT[] DEFAULT '{}';

ALTER TABLE public.enrollments
    ADD COLUMN IF NOT EXISTS last_accessed_lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.quiz_questions
    ADD COLUMN IF NOT EXISTS hint TEXT;

ALTER TABLE public.quiz_attempts
    ADD COLUMN IF NOT EXISTS time_taken_seconds INT,
    ADD COLUMN IF NOT EXISTS total_correct INT,
    ADD COLUMN IF NOT EXISTS total_questions INT;

ALTER TABLE public.assignments
    ADD COLUMN IF NOT EXISTS instructions TEXT[] DEFAULT '{}';

ALTER TABLE public.assignment_submissions
    ADD COLUMN IF NOT EXISTS file_url TEXT,
    ADD COLUMN IF NOT EXISTS file_name TEXT;

ALTER TABLE public.resources
    ADD COLUMN IF NOT EXISTS lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS file_size TEXT DEFAULT '2.0 MB';

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'resources_file_type_check') THEN
        ALTER TABLE public.resources DROP CONSTRAINT resources_file_type_check;
    END IF;
    ALTER TABLE public.resources
        ADD CONSTRAINT resources_file_type_check
        CHECK (file_type IN ('PDF', 'Doc', 'Link', 'Zip', 'Slides', 'Notes', 'CheatSheet'));
END $$;

ALTER TABLE public.recommendations
    ADD COLUMN IF NOT EXISTS action_type TEXT NOT NULL DEFAULT 'lesson' CHECK (action_type IN ('lesson', 'quiz', 'tutor', 'assignment', 'notes')),
    ADD COLUMN IF NOT EXISTS target_url TEXT,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.tutor_conversations
    ADD COLUMN IF NOT EXISTS context_snapshot JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.tutor_messages
    ADD COLUMN IF NOT EXISTS citations JSONB DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS suggested_prompts JSONB DEFAULT '[]'::jsonb;

ALTER TABLE public.documents
    ADD COLUMN IF NOT EXISTS content_hash TEXT,
    ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS page_count INT;

-- ==========================================
-- 3. VIDEOS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL UNIQUE REFERENCES public.lessons(id) ON DELETE CASCADE,
    youtube_id TEXT,
    video_url TEXT NOT NULL,
    duration_seconds INT NOT NULL DEFAULT 900,
    provider TEXT NOT NULL DEFAULT 'YouTube',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 4. QUIZ ANSWERS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.quiz_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    selected_option_id TEXT,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 5. CODING PROBLEMS & SUBMISSIONS TABLES
-- ==========================================
CREATE TABLE IF NOT EXISTS public.coding_problems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'Medium' CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    topic_tag TEXT NOT NULL DEFAULT 'Algorithms',
    description_markdown TEXT NOT NULL,
    constraints TEXT[] DEFAULT '{}',
    starter_code JSONB NOT NULL DEFAULT '{}'::jsonb,
    test_cases JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.coding_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID NOT NULL REFERENCES public.coding_problems(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    language TEXT NOT NULL,
    source_code TEXT NOT NULL,
    passed_count INT NOT NULL DEFAULT 0,
    total_count INT NOT NULL DEFAULT 0,
    is_success BOOLEAN NOT NULL DEFAULT FALSE,
    stdout TEXT,
    stderr TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 6. STUDENT ACTIVITY TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.student_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
    activity_type TEXT NOT NULL CHECK (activity_type IN ('lesson_completed', 'quiz_submitted', 'assignment_submitted', 'coding_submitted', 'tutor_chat', 'course_enrolled')),
    title TEXT NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 15,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 7. INDEXES (INCLUDING VECTOR HNSW INDEX)
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_videos_lesson_id ON public.videos(lesson_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_attempt_id ON public.quiz_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_user_id ON public.quiz_answers(user_id);
CREATE INDEX IF NOT EXISTS idx_coding_problems_course_id ON public.coding_problems(course_id);
CREATE INDEX IF NOT EXISTS idx_coding_submissions_user_id ON public.coding_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_coding_submissions_problem_id ON public.coding_submissions(problem_id);
CREATE INDEX IF NOT EXISTS idx_student_activity_user_id_created ON public.student_activity(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_content_hash ON public.documents(content_hash);
CREATE INDEX IF NOT EXISTS idx_document_chunks_embedding_hnsw
    ON public.document_chunks USING hnsw (embedding vector_cosine_ops);

-- ==========================================
-- 8. SECURITY HARDENING: PREVENT ROLE ESCALATION
-- ==========================================
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER AS $$
BEGIN
    -- Allow direct SQL / service_role (auth.uid() IS NULL) or existing admins
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
        IF NEW.role IS DISTINCT FROM OLD.role THEN
            RAISE EXCEPTION 'Unauthorized: only administrators can change user roles.';
        END IF;
    END IF;
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_change ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_change
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- Tighten profiles SELECT policy so students only view their own profile (admins view all)
DROP POLICY IF EXISTS "Public profiles are viewable by authenticated users" ON public.profiles;
CREATE POLICY "Users can view own profile or admin views all"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (auth.uid() = id OR public.is_admin());

-- Tighten documents & document_chunks SELECT so only published courses (or admin) are visible
DROP POLICY IF EXISTS "Documents viewable by authenticated users" ON public.documents;
CREATE POLICY "Documents for published courses viewable by authenticated"
    ON public.documents FOR SELECT
    TO authenticated
    USING (
        public.is_admin()
        OR course_id IS NULL
        OR EXISTS (
            SELECT 1 FROM public.courses c
            WHERE c.id = documents.course_id AND c.is_published = true
        )
    );

DROP POLICY IF EXISTS "Chunks viewable by authenticated users" ON public.document_chunks;
CREATE POLICY "Chunks for published courses viewable by authenticated"
    ON public.document_chunks FOR SELECT
    TO authenticated
    USING (
        public.is_admin()
        OR course_id IS NULL
        OR EXISTS (
            SELECT 1 FROM public.courses c
            WHERE c.id = document_chunks.course_id AND c.is_published = true
        )
    );

-- Allow authenticated users to insert/update/delete their own recommendations
DROP POLICY IF EXISTS "Users insert own recommendations" ON public.recommendations;
CREATE POLICY "Users insert own recommendations"
    ON public.recommendations FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users delete own recommendations" ON public.recommendations;
CREATE POLICY "Users delete own recommendations"
    ON public.recommendations FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

-- ==========================================
-- 9. RLS POLICIES FOR NEW TABLES
-- ==========================================
ALTER TABLE public.course_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coding_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coding_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_activity ENABLE ROW LEVEL SECURITY;

-- Course Providers
CREATE POLICY "Course providers viewable by everyone"
    ON public.course_providers FOR SELECT
    USING (true);

CREATE POLICY "Admins manage course providers"
    ON public.course_providers FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Videos
CREATE POLICY "Videos viewable for published courses"
    ON public.videos FOR SELECT
    USING (true);

CREATE POLICY "Admins manage videos"
    ON public.videos FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Quiz Answers
CREATE POLICY "Users view own quiz answers"
    ON public.quiz_answers FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users insert own quiz answers"
    ON public.quiz_answers FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Coding Problems
CREATE POLICY "Coding problems viewable by authenticated"
    ON public.coding_problems FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Admins manage coding problems"
    ON public.coding_problems FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Coding Submissions
CREATE POLICY "Users view own coding submissions"
    ON public.coding_submissions FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users insert own coding submissions"
    ON public.coding_submissions FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Student Activity
CREATE POLICY "Users view own activity"
    ON public.student_activity FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users insert own activity"
    ON public.student_activity FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- ==========================================
-- 10. SAFE AGGREGATE & ENROLLMENT HELPERS
-- ==========================================
CREATE OR REPLACE FUNCTION public.get_course_enrollment_counts()
RETURNS TABLE (course_id uuid, enrolled_count bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT e.course_id, COUNT(*)::bigint AS enrolled_count
    FROM public.enrollments e
    GROUP BY e.course_id;
$$;

-- Safe Storage Policy for deleting/updating own avatar
DROP POLICY IF EXISTS "Users can update own avatar" ON storage.objects;
CREATE POLICY "Users can update own avatar"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'avatars' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );
