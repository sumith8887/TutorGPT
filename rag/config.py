import os
from typing import List
from dotenv import load_dotenv

load_dotenv()


def _parse_csv(value: str) -> List[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


class Settings:
    PROJECT_NAME: str = "TutorGPT Python RAG Service"
    API_V1_STR: str = "/api/rag"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development").lower()
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))

    # Explicit CORS origins (never '*' with allow_credentials=True)
    CORS_ORIGINS: List[str] = _parse_csv(
        os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    )

    # Vector store & chunking
    VECTOR_STORE_BACKEND: str = os.getenv("VECTOR_STORE_BACKEND", "auto").lower()  # 'pgvector', 'memory', or 'auto'
    ALLOW_MEMORY_VECTOR_FALLBACK: bool = os.getenv("ALLOW_MEMORY_VECTOR_FALLBACK", "true").lower() == "true"
    EMBEDDING_DIM: int = int(os.getenv("EMBEDDING_DIM", "384"))
    CHUNK_SIZE: int = int(os.getenv("CHUNK_SIZE", "400"))
    CHUNK_OVERLAP: int = int(os.getenv("CHUNK_OVERLAP", "80"))
    TOP_K_CHUNKS: int = int(os.getenv("TOP_K_CHUNKS", "4"))
    MATCH_THRESHOLD: float = float(os.getenv("MATCH_THRESHOLD", "0.18"))

    # Supabase config (server-side only; never expose service role key to frontend)
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "").rstrip("/")
    SUPABASE_PUBLISHABLE_KEY: str = os.getenv("SUPABASE_PUBLISHABLE_KEY", os.getenv("SUPABASE_ANON_KEY", ""))
    SUPABASE_SERVICE_ROLE_KEY: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", os.getenv("SUPABASE_KEY", ""))

    # LLM Provider ('openai', 'groq', 'gemini', 'anthropic', or 'local')
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "local").lower()
    LLM_MODEL: str = os.getenv("LLM_MODEL", "gpt-4o-mini")
    LLM_API_KEY: str = os.getenv("LLM_API_KEY", "")
    LLM_TIMEOUT_SECONDS: float = float(os.getenv("LLM_TIMEOUT_SECONDS", "25.0"))
    LLM_MAX_RETRIES: int = int(os.getenv("LLM_MAX_RETRIES", "2"))

    # Embedding Provider ('openai', 'gemini', or 'local')
    EMBEDDING_PROVIDER: str = os.getenv("EMBEDDING_PROVIDER", "local").lower()
    EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
    EMBEDDING_API_KEY: str = os.getenv("EMBEDDING_API_KEY", "")

    # External Secure Code Execution Sandbox ('piston', 'judge0', or 'none')
    CODE_EXECUTION_PROVIDER: str = os.getenv("CODE_EXECUTION_PROVIDER", "none").lower()
    CODE_EXECUTION_API_URL: str = os.getenv("CODE_EXECUTION_API_URL", "").rstrip("/")
    CODE_EXECUTION_API_KEY: str = os.getenv("CODE_EXECUTION_API_KEY", "")

    # Security & Rate Limiting
    MAX_UPLOAD_SIZE_MB: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "20"))
    RATE_LIMIT_CHAT_PER_MIN: int = int(os.getenv("RATE_LIMIT_CHAT_PER_MIN", "25"))
    RATE_LIMIT_INGEST_PER_MIN: int = int(os.getenv("RATE_LIMIT_INGEST_PER_MIN", "15"))

    @property
    def has_supabase_auth(self) -> bool:
        return bool(self.SUPABASE_URL and (self.SUPABASE_PUBLISHABLE_KEY or self.SUPABASE_SERVICE_ROLE_KEY))

    @property
    def has_supabase_admin(self) -> bool:
        return bool(self.SUPABASE_URL and self.SUPABASE_SERVICE_ROLE_KEY)


settings = Settings()
