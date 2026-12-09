import os
try:
    from pydantic_settings import BaseSettings
except ImportError:
    BaseSettings = object


class Settings:
    PROJECT_NAME: str = "TutorGPT Python RAG Service"
    API_V1_STR: str = "/api/rag"
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    
    # Vector store & embeddings
    EMBEDDING_DIM: int = 384  # MiniLM / Lightweight embedding dimension
    CHUNK_SIZE: int = 400     # Characters per chunk
    CHUNK_OVERLAP: int = 80   # Overlap characters
    TOP_K_CHUNKS: int = int(os.getenv("TOP_K_CHUNKS", "3"))
    
    # Supabase config
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "")

    # LLM & Embedding Model Provider
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "local")  # 'openai', 'groq', or 'local'
    LLM_MODEL: str = os.getenv("LLM_MODEL", "gpt-4o-mini")
    LLM_API_KEY: str = os.getenv("LLM_API_KEY", "")

    EMBEDDING_PROVIDER: str = os.getenv("EMBEDDING_PROVIDER", "local")
    EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
    EMBEDDING_API_KEY: str = os.getenv("EMBEDDING_API_KEY", "")

settings = Settings()
