# TutorGPT Python RAG Service Architecture

This microservice provides Retrieval-Augmented Generation (RAG) capabilities for TutorGPT.

## Directory Layout & Pipeline

```text
rag/
├── ingestion/               # PDF, Document & Video Transcript Loaders
│   ├── pdfLoader/           # PyMuPDF / Unstructured PDF extraction
│   ├── documentLoader/      # Markdown & DOCX document parser
│   ├── transcriptLoader/    # YouTube & NPTEL transcript sync
│   └── contentCleaner/      # Noise reduction & text normalization
├── processing/              # Text Chunking & Embeddings
│   ├── chunking/            # RecursiveCharacterTextSplitter (500 tokens, 50 overlap)
│   ├── embeddings/          # SentenceTransformers / OpenAI Embeddings
│   └── metadata/            # Course, Module & Topic tagging
├── retrieval/               # Vector Search & Reranking
│   ├── retriever/           # pgvector HNSW similarity search
│   ├── reranker/            # Cross-Encoder / Cohere Rerank
│   └── filters/             # Course & Lesson metadata filters
├── generation/              # Prompt Templates & LLM Synthesis
│   ├── prompts/             # Contextual system prompts & hint guards
│   ├── tutor/               # Specialized Tutor agent logic
│   └── responseFormatter/   # Markdown & math formatting
├── vectorstore/             # Supabase pgvector client wrapper
├── evaluation/              # RAGAS metrics & retrieval accuracy benchmarks
└── main.py                  # FastAPI Application Entrypoint
```
