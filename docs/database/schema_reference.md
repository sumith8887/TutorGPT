# Database Schema Reference - Supabase PostgreSQL

Detailed reference for the 13 public tables in the TutorGPT database schema.

---

## Entity Relationship Summary

- `auth.users` -> `public.profiles` (1:1 via PostgreSQL trigger)
- `courses` -> `modules` (1:N) -> `lessons` (1:N)
- `courses` -> `quizzes` (1:N) -> `quiz_questions` (1:N)
- `courses` -> `assignments` (1:N) -> `assignment_submissions` (1:N)
- `courses` -> `resources` (1:N)
- `profiles` -> `enrollments` (1:N) -> `courses`
- `profiles` -> `lesson_progress` (1:N) -> `lessons`
- `profiles` -> `quiz_attempts` (1:N) -> `quizzes`
- `profiles` -> `tutor_conversations` (1:N) -> `tutor_messages` (1:N)

---

## Key Table Structures

### 1. `profiles`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY, REFERENCES auth.users(id) | User auth UUID |
| `email` | TEXT | NOT NULL, UNIQUE | User email address |
| `full_name` | TEXT | | Full display name |
| `role` | TEXT | DEFAULT 'student', CHECK (role IN ('student', 'admin')) | User role |
| `streak_days` | INT | DEFAULT 0 | Consecutive daily study streak |
| `points` | INT | DEFAULT 0 | Gamification reward points |

### 2. `courses`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY | Course UUID |
| `title` | TEXT | NOT NULL | Course title |
| `provider` | TEXT | CHECK (provider IN ('NPTEL', 'SWAYAM', 'TutorGPT')) | Course platform provider |
| `category` | TEXT | NOT NULL | Subject area |
| `is_published` | BOOLEAN | DEFAULT TRUE | Publication status |

### 3. `lessons`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | PRIMARY KEY | Lesson UUID |
| `module_id` | UUID | REFERENCES modules(id) ON DELETE CASCADE | Parent module |
| `video_url` | TEXT | | Embeddable lecture video URL |
| `notes_markdown` | TEXT | | Markdown lecture notes |
| `transcript_text` | TEXT | | Video transcript used for RAG embeddings |
