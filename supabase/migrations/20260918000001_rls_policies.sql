-- TutorGPT Schema Migration: Row Level Security (RLS) Policies
-- File: supabase/migrations/20260918000001_rls_policies.sql

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_messages ENABLE ROW LEVEL SECURITY;

-- Helper Function: Is Admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- 1. PROFILES POLICIES
-- ==========================================
CREATE POLICY "Public profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- ==========================================
-- 2. COURSES POLICIES
-- ==========================================
CREATE POLICY "Published courses are viewable by everyone"
  ON public.courses FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admins can insert courses"
  ON public.courses FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update courses"
  ON public.courses FOR UPDATE
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can delete courses"
  ON public.courses FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ==========================================
-- 3. MODULES POLICIES
-- ==========================================
CREATE POLICY "Modules are viewable by everyone"
  ON public.modules FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage modules"
  ON public.modules FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ==========================================
-- 4. LESSONS POLICIES
-- ==========================================
CREATE POLICY "Lessons are viewable by everyone"
  ON public.lessons FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage lessons"
  ON public.lessons FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ==========================================
-- 5. ENROLLMENTS POLICIES
-- ==========================================
CREATE POLICY "Users can view their own enrollments"
  ON public.enrollments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can enroll themselves in courses"
  ON public.enrollments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own enrollment status"
  ON public.enrollments FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- ==========================================
-- 6. LESSON PROGRESS POLICIES
-- ==========================================
CREATE POLICY "Users can view their own lesson progress"
  ON public.lesson_progress FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can track/update their own lesson progress"
  ON public.lesson_progress FOR ALL
  TO authenticated
  USING (auth.uid() = user_id);

-- ==========================================
-- 7. QUIZZES & QUESTIONS POLICIES
-- ==========================================
CREATE POLICY "Quizzes are viewable by authenticated users"
  ON public.quizzes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Quiz questions are viewable by authenticated users"
  ON public.quiz_questions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage quizzes"
  ON public.quizzes FOR ALL
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can manage quiz questions"
  ON public.quiz_questions FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ==========================================
-- 8. QUIZ ATTEMPTS POLICIES
-- ==========================================
CREATE POLICY "Users can view their own quiz attempts"
  ON public.quiz_attempts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can submit quiz attempts"
  ON public.quiz_attempts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ==========================================
-- 9. ASSIGNMENTS & SUBMISSIONS POLICIES
-- ==========================================
CREATE POLICY "Assignments are viewable by authenticated users"
  ON public.assignments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage assignments"
  ON public.assignments FOR ALL
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Users can view their own submissions"
  ON public.assignment_submissions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can submit assignments"
  ON public.assignment_submissions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pending submissions"
  ON public.assignment_submissions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- ==========================================
-- 10. RESOURCES POLICIES
-- ==========================================
CREATE POLICY "Resources are viewable by authenticated users"
  ON public.resources FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage resources"
  ON public.resources FOR ALL
  TO authenticated
  USING (public.is_admin());

-- ==========================================
-- 11. TUTOR CONVERSATIONS & MESSAGES POLICIES
-- ==========================================
CREATE POLICY "Users can view their own tutor conversations"
  ON public.tutor_conversations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own tutor conversations"
  ON public.tutor_conversations FOR ALL
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view messages from their conversations"
  ON public.tutor_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tutor_conversations
      WHERE id = tutor_messages.conversation_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert messages into their conversations"
  ON public.tutor_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tutor_conversations
      WHERE id = tutor_messages.conversation_id AND user_id = auth.uid()
    )
  );
