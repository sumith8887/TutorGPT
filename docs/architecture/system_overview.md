# System Overview - TutorGPT Architecture

**TutorGPT** is an AI-powered Learning Management System (LMS) with a personalized Retrieval-Augmented Generation (RAG) AI Tutor specifically designed for NPTEL and SWAYAM course material.

---

## Architecture Diagram

```
+-------------------------------------------------------------------+
|                        Frontend Layer                             |
|       React + TypeScript + Vite + Tailwind CSS + Lucide           |
|                                                                   |
|   +-------------------+  +-------------------+  +---------------+ |
|   |   Student Portal  |  |    Admin Portal   |  |   AI Tutor    | |
|   | (Dashboard/Quiz/  |  |  (Course Edit/    |  |    Drawer     | |
|   |  Video/Coding)    |  |   Import NPTEL)   |  | (Context-Aware)| |
|   +---------+---------+  +---------+---------+  +-------+-------+ |
+-------------|----------------------|--------------------|---------+
              |                      |                    |
              v                      v                    v
+-----------------------------------------+  +----------------------+
|       Supabase Backend Service          |  | Python RAG Service   |
|                                         |  |  (FastAPI + Vector   |
| - Postgres Database (13 Tables)         |  |   Similarity Index)  |
| - Row Level Security (RLS)              |  |                      |
| - Auth & Automated Profile Triggers     |  | - Transcript Chunker |
| - Course Content, Quizzes, Progress     |  | - Context Retriever  |
+-----------------------------------------+  +----------------------+
```

---

## Core Components

1. **Frontend Application (`frontend/`)**:
   - Single Page Application (SPA) built with React 18 and Vite.
   - Context-aware global `TutorContext` capturing active page, lesson, quiz question, and coding problem details.
   - Isolated service layer (`courseService`, `tutorService`, `quizService`) allowing instant transition between mock data, Supabase, and Python RAG API.

2. **Database & Backend Layer (`supabase/`)**:
   - PostgreSQL schema with 13 tables covering profiles, NPTEL/SWAYAM courses, modules, video lessons (with transcript texts), quizzes, assignments, and learning resources.
   - Row Level Security (RLS) policies enforcing student data isolation and admin authoring capabilities.

3. **Python RAG Microservice (`rag/`)**:
   - FastAPI microservice running on port `8000`.
   - Ingests transcript text and PDF resources.
   - Computes normalized vector embeddings and performs metadata-filtered Top-K cosine similarity retrieval.
   - Enforces pedagogical rules (e.g. Hint mode for quizzes to avoid revealing answers).
