# Database Schema Reference - Supabase PostgreSQL

Reference for the TutorGPT database schema across `supabase/migrations/20260918000000..05`.

---

## Tables Overview

1. `profiles` — User identity (`auth.users` 1:1), `role` (`student` | `admin` | `instructor`), `streak_days`, `points`, `bio`, `learning_preferences`. Protected against self-role escalation via trigger.
2. `course_providers` — Provider registry (`NPTEL`, `SWAYAM`, `TutorGPT`).
3. `courses` — Course catalog metadata (`provider`, `institution`, `source_url`, `is_published`, etc.).
4. `modules` — Ordered course modules (`course_id` FK).
5. `lessons` — Lesson metadata, `lesson_type`, `video_url`, `notes_markdown`, `transcript_text`, `key_concepts`.
6. `videos` — Structured video metadata (`lesson_id` 1:1, `youtube_id`, `video_url`, `duration_seconds`).
7. `resources` — Course downloadable files/links (`PDF`, `Slides`, `Notes`, `CheatSheet`, `Doc`, `Link`, `Zip`).
8. `enrollments` — Student-course enrollments, `progress_percentage`, `status`, `last_accessed_lesson_id`.
9. `lesson_progress` — Per-student lesson completion and playback position.
10. `quizzes` & `quiz_questions` — Assessments with passing score, time limit, options JSONB, `correct_option_id`, `explanation`, `topic_tag`, `hint`.
11. `quiz_attempts` & `quiz_answers` — Persisted quiz attempt scores and per-question answer breakdown.
12. `assignments` & `assignment_submissions` — Course assignments, due dates, instructions, student submissions (`content`, `file_url`, `file_name`, `grade`, `feedback`).
13. `coding_problems` & `coding_submissions` — Coding challenges, starter code, test cases, and student execution/submission history.
14. `student_topic_performance` — Rolling topic-level accuracy and attempt counts per student/course.
15. `recommendations` — Personalized learning actions generated from performance and activity.
16. `student_activity` — Timestamped study events powering streaks, recent activity, and 14-day activity charts.
17. `tutor_conversations` & `tutor_messages` — Persistent AI Tutor chat sessions with `context_snapshot`, `citations`, and `suggested_prompts`.
18. `documents`, `document_chunks`, `ingestion_jobs` — RAG document registry, `vector(384)` embeddings with HNSW cosine index, and ingestion job tracking.

---

## Key Database Functions & Triggers

- `public.handle_new_user()` — Trigger on `auth.users` insert; creates `public.profiles` with forced `'student'` role.
- `public.prevent_profile_privilege_escalation()` — `BEFORE UPDATE` trigger on `public.profiles`; blocks non-admins from changing `role`.
- `public.is_admin()` — `SECURITY DEFINER` RLS helper checking `role = 'admin'`.
- `public.match_document_chunks(...)` — Cosine similarity `pgvector` search filtered by optional `course_id` and `lesson_id`.
- `public.get_course_enrollment_counts()` — Safe aggregate enrollment counts per course without exposing private student rows.
