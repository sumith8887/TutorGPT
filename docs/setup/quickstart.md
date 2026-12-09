# TutorGPT Quickstart & Local Setup Guide

Follow this guide to set up and run **TutorGPT** on your local system.

---

## Prerequisites

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **Python**: v3.10 or higher
- **Docker & Docker Compose** (Optional for containerized run)

---

## Quickstart via Docker Compose (Recommended)

To start both the **Frontend UI** and **Python RAG Microservice** together:

```bash
docker-compose up --build
```

- **Frontend Application**: `http://localhost:5173`
- **Python RAG API**: `http://localhost:8000`
- **RAG Swagger Interactive Docs**: `http://localhost:8000/docs`

---

## Standalone Development Run

### 1. Running the Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

The React + Vite application will open at `http://localhost:5173`.

### 2. Running the Python RAG Microservice (`rag/`)

```bash
cd rag
pip install -r requirements.txt
python main.py
```

The FastAPI service will listen on `http://localhost:8000`.

---

## Supabase Database Migration & Seed

To apply database migrations and populate sample NPTEL/SWAYAM courses to a Supabase project:

1. Install Supabase CLI:
   ```bash
   npm install -g supabase
   ```
2. Apply migrations and seed data:
   ```bash
   supabase db reset
   ```
   Or execute `supabase/migrations/*.sql` and `supabase/seed/seed.sql` directly inside the Supabase SQL Editor.
