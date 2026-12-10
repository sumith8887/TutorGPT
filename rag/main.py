"""
TutorGPT Python RAG Service API
FastAPI Backend for Authenticated Vector Retrieval, Document Ingestion,
Secure Code Sandbox Proxy, and Context-Aware AI Tutoring.
"""

import time
import uuid
from collections import defaultdict, deque
from typing import Any, Deque, Dict, List, Optional

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from config import settings
from ingestion.chunker import chunker
from ingestion.extractor import clean_extracted_text, compute_content_hash, extract_from_upload
from ingestion.ingest_data import ingest_sample_data
from services.code_executor import CodeSandboxBlocker, execute_in_sandbox
from services.embedding_provider import embedding_provider
from services.llm_provider import LLMProviderError, llm_provider
from services.rag_service import rag_service
from services.supabase_client import supabase_backend
from vector_store.index_manager import vector_store

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="TutorGPT Python Microservice for RAG, Vector Search, Document Ingestion, and AI Tutoring",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

# Development fallback stores (used ONLY when Supabase persistence is not active)
_dev_ingestion_jobs: Dict[str, Dict[str, Any]] = {}
_dev_conversations: Dict[str, Dict[str, Any]] = {}
_rate_buckets: Dict[str, Deque[float]] = defaultdict(deque)


@app.on_event("startup")
def startup_event() -> None:
    if vector_store.active_backend() == "memory_dev_fallback":
        ingest_sample_data()


# ==========================================
# Pydantic Schemas
# ==========================================
class TutorContextModel(BaseModel):
    contentType: Optional[str] = "general"
    courseId: Optional[str] = None
    courseTitle: Optional[str] = None
    provider: Optional[str] = None
    moduleId: Optional[str] = None
    moduleTitle: Optional[str] = None
    lessonId: Optional[str] = None
    lessonTitle: Optional[str] = None
    topic: Optional[str] = None
    quizId: Optional[str] = None
    questionId: Optional[str] = None
    questionText: Optional[str] = None
    problemId: Optional[str] = None
    codingProblem: Optional[str] = None
    problemTitle: Optional[str] = None
    language: Optional[str] = "Python"
    userCode: Optional[str] = None
    weakTopics: Optional[List[str]] = None
    overallProgress: Optional[float] = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000, description="Student query prompt")
    conversation_id: Optional[str] = None
    context: Optional[TutorContextModel] = None


class CitationModel(BaseModel):
    id: str
    source: str
    title: str
    document_id: Optional[str] = None
    page_number: Optional[int] = None
    chunk_index: Optional[int] = None
    score: float


class ChatResponse(BaseModel):
    answer: str
    citations: List[CitationModel]
    suggested_prompts: List[str]
    conversation_id: str
    retrieval_status: str
    llm_provider: str
    vector_backend: str


class DocumentIngestRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=250)
    course_id: str = Field(..., min_length=1)
    module_id: Optional[str] = None
    lesson_id: Optional[str] = None
    provider: Optional[str] = "NPTEL"
    content_text: str = Field(..., min_length=10, max_length=500000)


class IngestionJobResponse(BaseModel):
    job_id: str
    document_id: str
    status: str
    chunks_created: int
    message: str


class CodeExecutionRequest(BaseModel):
    problem_id: str = Field(..., min_length=1)
    language: str = Field(..., pattern="^(python|javascript|cpp)$")
    source_code: str = Field(..., min_length=1, max_length=50000)
    test_cases: List[Dict[str, Any]] = Field(default_factory=list)


# ==========================================
# Security & Rate Limiting Dependencies
# ==========================================
def get_current_user(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Provide a valid Bearer token.",
        )

    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Authorization header format. Expected 'Bearer <token>'.",
        )

    token = parts[1].strip()
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Empty bearer token.")

    if not settings.has_supabase_auth:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase authentication is not configured on the RAG backend.",
        )

    user = supabase_backend.verify_user_jwt(token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Supabase session token.",
        )
    return user


def require_admin_user(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator privileges required for this operation.",
        )
    return current_user


def enforce_rate_limit(bucket_prefix: str, limit_per_min: int, request: Request, user_id: str) -> None:
    now = time.time()
    client_ip = request.client.host if request.client else "unknown"
    key = f"{bucket_prefix}:{user_id}:{client_ip}"
    dq = _rate_buckets[key]
    while dq and now - dq[0] > 60.0:
        dq.popleft()
    if len(dq) >= limit_per_min:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please wait a moment before sending more requests.",
        )
    dq.append(now)


# ==========================================
# Health Routes
# ==========================================
@app.get("/", tags=["Health"])
@app.get("/health", tags=["Health"])
@app.get("/api/rag/health", tags=["Health"])
def health_check() -> Dict[str, Any]:
    stats = vector_store.get_stats()
    return {
        "service": settings.PROJECT_NAME,
        "status": "online",
        "vector_store": stats,
        "llm_provider": llm_provider.provider_name,
        "code_execution_configured": settings.CODE_EXECUTION_PROVIDER not in ("", "none") and bool(settings.CODE_EXECUTION_API_URL),
        "api_version": "2.0.0",
    }


# ==========================================
# Tutor RAG Chat & History Routes
# ==========================================
@app.post("/api/tutor/chat", response_model=ChatResponse, tags=["Tutor"])
@app.post("/api/rag/chat", response_model=ChatResponse, tags=["Tutor"])
def tutor_chat(
    payload: ChatRequest,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> ChatResponse:
    enforce_rate_limit("chat", settings.RATE_LIMIT_CHAT_PER_MIN, request, current_user["id"])

    try:
        context_dict = payload.context.model_dump() if payload.context else {}
        user_jwt = current_user.get("token")
        rag_output = rag_service.process_chat_query(
            query=payload.message,
            context=context_dict,
            user_jwt=user_jwt,
        )

        title = (
            context_dict.get("topic")
            or context_dict.get("lessonTitle")
            or context_dict.get("courseTitle")
            or "TutorGPT Session"
        )
        conv_id: Optional[str] = None

        # Persist conversation in Supabase when configured and user has UUID
        if settings.SUPABASE_URL and (settings.has_supabase_admin or user_jwt):
            try:
                conv_id = supabase_backend.save_tutor_turn(
                    user_id=current_user["id"],
                    conversation_id=payload.conversation_id,
                    course_id=context_dict.get("courseId"),
                    title=title,
                    user_message=payload.message,
                    tutor_message=rag_output["answer"],
                    context_snapshot=context_dict,
                    citations=rag_output["citations"],
                    suggested_prompts=rag_output["suggested_prompts"],
                    user_jwt=user_jwt,
                )
            except Exception:
                # Conversation persistence failure should not hide a generated answer,
                # though fallback memory ID is used only if DB write couldn't complete.
                conv_id = None

        if not conv_id:
            conv_id = payload.conversation_id or str(uuid.uuid4())
            if conv_id not in _dev_conversations:
                _dev_conversations[conv_id] = {
                    "user_id": current_user["id"],
                    "title": title,
                    "messages": [],
                }
            if _dev_conversations[conv_id]["user_id"] == current_user["id"]:
                _dev_conversations[conv_id]["messages"].extend([
                    {"sender": "user", "text": payload.message, "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())},
                    {
                        "sender": "tutor",
                        "text": rag_output["answer"],
                        "citations": rag_output["citations"],
                        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                    },
                ])

        return ChatResponse(
            answer=rag_output["answer"],
            citations=rag_output["citations"],
            suggested_prompts=rag_output["suggested_prompts"],
            conversation_id=conv_id,
            retrieval_status=rag_output["retrieval_status"],
            llm_provider=rag_output["llm_provider"],
            vector_backend=rag_output["vector_backend"],
        )
    except LLMProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process tutor request at this time.",
        ) from exc


@app.get("/api/tutor/conversations", tags=["Tutor"])
def list_conversations(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    user_jwt = current_user.get("token")
    if settings.SUPABASE_URL and (settings.has_supabase_admin or user_jwt):
        rows = supabase_backend.list_conversations(current_user["id"], user_jwt=user_jwt)
        return {"conversations": rows}

    return {
        "conversations": [
            {
                "id": cid,
                "title": conv["title"],
                "message_count": len(conv["messages"]),
                "last_message": conv["messages"][-1]["text"] if conv["messages"] else "",
            }
            for cid, conv in _dev_conversations.items()
            if conv["user_id"] == current_user["id"]
        ]
    }


@app.get("/api/tutor/conversations/{conversation_id}/messages", tags=["Tutor"])
def get_conversation_messages(
    conversation_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    user_jwt = current_user.get("token")
    if settings.SUPABASE_URL and (settings.has_supabase_admin or user_jwt):
        msgs = supabase_backend.get_conversation_messages(
            current_user["id"], conversation_id, user_jwt=user_jwt
        )
        return {"messages": msgs}

    conv = _dev_conversations.get(conversation_id)
    if not conv or conv["user_id"] != current_user["id"]:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"messages": conv["messages"]}


# ==========================================
# Admin Document Ingestion Routes
# ==========================================
def _ingest_pages_pipeline(
    *,
    title: str,
    course_id: str,
    module_id: Optional[str],
    lesson_id: Optional[str],
    provider: str,
    file_type: str,
    pages: List[Dict[str, Any]],
    page_count: Optional[int],
    current_user: Dict[str, Any],
) -> IngestionJobResponse:
    combined_text = "\n\n".join(str(p.get("text", "")) for p in pages)
    content_hash = compute_content_hash(combined_text)
    user_jwt = current_user.get("token")

    use_pgvector = vector_store.active_backend(has_user_jwt=bool(user_jwt)) == "pgvector"
    base_meta = {
        "course_id": course_id,
        "module_id": module_id,
        "lesson_id": lesson_id,
        "document_title": title,
        "lesson_title": title,
        "provider": provider or "NPTEL",
        "file_type": file_type,
    }

    if use_pgvector:
        dup = supabase_backend.find_document_by_hash(content_hash, course_id)
        if dup and dup.get("status") == "completed":
            return IngestionJobResponse(
                job_id=str(uuid.uuid4()),
                document_id=str(dup["id"]),
                status="duplicate_skipped",
                chunks_created=0,
                message=f"Document '{dup.get('title', title)}' with identical content is already indexed.",
            )

        created = supabase_backend.create_document_and_job(
            title=title,
            course_id=course_id,
            module_id=module_id,
            lesson_id=lesson_id,
            provider=provider or "NPTEL",
            file_type=file_type,
            content_hash=content_hash,
            uploaded_by=current_user.get("id"),
            page_count=page_count,
            user_jwt=user_jwt,
        )
        doc_id = str(created["document"]["id"])
        job_id = str(created["job"]["id"])

        try:
            chunks = chunker.split_pages(pages, {**base_meta, "document_id": doc_id})
            if not chunks:
                raise ValueError("Document produced zero indexable text chunks.")
            embeddings = embedding_provider.embed_texts([c["text"] for c in chunks])
            count = supabase_backend.insert_document_chunks(doc_id, chunks, embeddings, user_jwt=user_jwt)
            supabase_backend.complete_ingestion_job(doc_id, job_id, "completed", chunks_created=count, user_jwt=user_jwt)
            return IngestionJobResponse(
                job_id=job_id,
                document_id=doc_id,
                status="completed",
                chunks_created=count,
                message=f"Successfully ingested {count} chunks into pgvector.",
            )
        except Exception as exc:
            supabase_backend.complete_ingestion_job(
                doc_id, job_id, "failed", chunks_created=0, error_message=str(exc), user_jwt=user_jwt
            )
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Document ingestion into vector database failed.",
            ) from exc

    # Development fallback (memory vector store)
    doc_id = str(uuid.uuid4())
    job_id = str(uuid.uuid4())
    chunks = chunker.split_pages(pages, {**base_meta, "document_id": doc_id})
    vector_store.add_chunks(chunks)
    job_record = {
        "job_id": job_id,
        "document_id": doc_id,
        "status": "completed",
        "chunks_created": len(chunks),
        "message": f"Ingested {len(chunks)} chunks into development memory vector store.",
    }
    _dev_ingestion_jobs[job_id] = job_record
    return IngestionJobResponse(**job_record)


@app.post("/api/ingestion/documents", response_model=IngestionJobResponse, tags=["Ingestion"])
def ingest_document(
    doc: DocumentIngestRequest,
    request: Request,
    current_user: Dict[str, Any] = Depends(require_admin_user),
) -> IngestionJobResponse:
    enforce_rate_limit("ingest", settings.RATE_LIMIT_INGEST_PER_MIN, request, current_user["id"])
    cleaned = clean_extracted_text(doc.content_text)
    if not cleaned:
        raise HTTPException(status_code=400, detail="Document text is empty after cleaning.")

    return _ingest_pages_pipeline(
        title=doc.title,
        course_id=doc.course_id,
        module_id=doc.module_id,
        lesson_id=doc.lesson_id,
        provider=doc.provider or "NPTEL",
        file_type="Text",
        pages=[{"page_number": 1, "text": cleaned}],
        page_count=1,
        current_user=current_user,
    )


@app.post("/api/ingestion/upload", response_model=IngestionJobResponse, tags=["Ingestion"])
async def upload_and_ingest_file(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(...),
    course_id: str = Form(...),
    module_id: Optional[str] = Form(None),
    lesson_id: Optional[str] = Form(None),
    provider: str = Form("NPTEL"),
    current_user: Dict[str, Any] = Depends(require_admin_user),
) -> IngestionJobResponse:
    enforce_rate_limit("ingest", settings.RATE_LIMIT_INGEST_PER_MIN, request, current_user["id"])
    raw_bytes = await file.read()
    try:
        pages, page_count, file_type = extract_from_upload(file.filename or "", raw_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return _ingest_pages_pipeline(
        title=title.strip() or (file.filename or "Uploaded Document"),
        course_id=course_id,
        module_id=module_id,
        lesson_id=lesson_id,
        provider=provider,
        file_type=file_type,
        pages=pages,
        page_count=page_count,
        current_user=current_user,
    )


@app.get("/api/ingestion/documents", tags=["Ingestion"])
def list_ingested_documents(current_user: Dict[str, Any] = Depends(require_admin_user)) -> Dict[str, Any]:
    user_jwt = current_user.get("token")
    if settings.SUPABASE_URL and (settings.has_supabase_admin or user_jwt):
        docs = supabase_backend.list_documents_with_jobs(user_jwt=user_jwt)
        return {"documents": docs}
    return {"documents": list(_dev_ingestion_jobs.values())}


@app.get("/api/ingestion/jobs/{job_id}", tags=["Ingestion"])
def get_job_status(
    job_id: str,
    current_user: Dict[str, Any] = Depends(require_admin_user),
) -> Dict[str, Any]:
    user_jwt = current_user.get("token")
    if settings.SUPABASE_URL and (settings.has_supabase_admin or user_jwt):
        job = supabase_backend.get_ingestion_job(job_id, user_jwt=user_jwt)
        if job:
            return job
    if job_id in _dev_ingestion_jobs:
        return _dev_ingestion_jobs[job_id]
    raise HTTPException(status_code=404, detail="Ingestion job not found.")


# ==========================================
# Secure External Code Execution Sandbox Proxy
# ==========================================
@app.post("/api/code/execute", tags=["Coding"])
def execute_code(
    payload: CodeExecutionRequest,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    enforce_rate_limit("code", 20, request, current_user["id"])
    try:
        return execute_in_sandbox(payload.language, payload.source_code, payload.test_cases)
    except CodeSandboxBlocker as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=exc.message,
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="External code execution sandbox failed to respond.",
        ) from exc


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
