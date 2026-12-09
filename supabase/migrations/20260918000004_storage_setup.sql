-- TutorGPT Schema Migration: Supabase Storage Buckets & Policies
-- File: supabase/migrations/20260918000004_storage_setup.sql

-- 1. Create Storage Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
    ('course-resources', 'course-resources', true, 52428800, ARRAY['application/pdf', 'application/zip', 'text/plain', 'image/png', 'image/jpeg']),
    ('course-documents', 'course-documents', false, 52428800, ARRAY['application/pdf', 'text/plain', 'text/markdown']),
    ('assignment-submissions', 'assignment-submissions', false, 20971520, ARRAY['application/pdf', 'application/zip', 'text/plain', 'text/x-python']),
    ('avatars', 'avatars', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ==========================================
-- 2. STORAGE POLICIES
-- ==========================================

-- Course Resources: Authenticated users can view/download, Admins can upload & delete
CREATE POLICY "Course resources viewable by authenticated"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (bucket_id = 'course-resources');

CREATE POLICY "Admins can upload course resources"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'course-resources' AND public.is_admin());

CREATE POLICY "Admins can delete course resources"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'course-resources' AND public.is_admin());

-- Course Documents (RAG materials): Admins only
CREATE POLICY "Admins can manage course documents"
    ON storage.objects FOR ALL
    TO authenticated
    USING (bucket_id = 'course-documents' AND public.is_admin());

-- Assignment Submissions: Users can upload and view own submissions, Admins can view all
CREATE POLICY "Students can upload assignment submissions"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'assignment-submissions' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Students and Admins can view submissions"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'assignment-submissions' AND
        ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
    );

-- Avatars: Public read, user can upload their own avatar
CREATE POLICY "Avatars publicly viewable"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload own avatar"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'avatars' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );
