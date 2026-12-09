"""
TutorGPT Python RAG Service API
FastAPI Backend for Vector Retrieval, Document Ingestion, Context Synthesis, and LLM Chat.
"""

import uuid
from typing import Dict, Any, List, Optional
from fastapi import FastAPI, HTTPException, Header, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from config import settings
from services.rag_service import rag_service
from vector_store.index_manager import vector_store
from ingestion.ingest_data import ingest_sample_data
from ingestion.chunker import chunker

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="TutorGPT Python Microservice for RAG, Vector Search, Ingestion, and AI Tutoring",
    version="1.0.0",
)

# Enable CORS for Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for ingestion jobs & mock conversations
ingestion_jobs_db: Dict[str, Dict[str, Any]] = {}
conversations_db: Dict[str, List[Dict[str, Any]]] = {}

# Initialize sample course vector store on startup
@app.on_event("startup")
def startup_event():
    ingest_sample_data()
    print("TutorGPT RAG Service initialized with sample course vector indices.")

# Models
class TutorContextModel(BaseModel):
    contentType: Optional[str] = "general"
    courseId: Optional[str] = None
    courseTitle: Optional[str] = None
    moduleId: Optional[str] = None
    moduleTitle: Optional[str] = None
    lessonId: Optional[str] = None
    lessonTitle: Optional[str] = None
    topic: Optional[str] = None
    questionId: Optional[str] = None
    questionText: Optional[str] = None
    codingProblem: Optional[str] = None
    problemTitle: Optional[str] = None
    language: Optional[str] = "Python"
    weakTopics: Optional[List[str]] = None

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="Student query prompt")
    context: Optional[TutorContextModel] = None

class CitationModel(BaseModel):
    id: str
    source: str
    title: str
    score: float

class ChatResponse(BaseModel):
    answer: str
    citations: List[CitationModel]
    suggested_prompts: List[str]
    conversation_id: str

class DocumentIngestRequest(BaseModel):
    title: str
    course_id: str
    module_id: Optional[str] = None
    lesson_id: Optional[str] = None
    provider: Optional[str] = "NPTEL"
    content_text: str

class IngestionJobResponse(BaseModel):
    job_id: str
    document_id: str
    status: str
    chunks_created: int
    message: str

# Helper for authentication token verification
def verify_bearer_token(authorization: Optional[str] = Header(None)) -> str:
    if not authorization:
        # For development / fallback, assign anonymous session identity
        return "anon-user-001"
    
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Authorization header format. Expected 'Bearer <token>'"
        )
    return parts[1]

# Routes
@app.get("/", tags=["Health"])
@app.get("/health", tags=["Health"])
def health_check():
    stats = vector_store.get_stats()
    return {
        "service": settings.PROJECT_NAME,
        "status": "online",
        "vector_store": stats,
        "api_version": "1.0.0"
    }

@app.post("/api/tutor/chat", response_model=ChatResponse, tags=["Tutor"])
def tutor_chat(
    payload: ChatRequest,
    user_token: str = Depends(verify_bearer_token)
):
    try:
        context_dict = payload.context.dict() if payload.context else {}
        rag_output = rag_service.process_chat_query(payload.message, context_dict)

        conv_id = str(uuid.uuid4())
        
        # Save message in memory store
        if conv_id not in conversations_db:
            conversations_db[conv_id] = []
        
        conversations_db[conv_id].append({
            "sender": "user",
            "text": payload.message,
            "timestamp": "Just now"
        })
        conversations_db[conv_id].append({
            "sender": "tutor",
            "text": rag_output["answer"],
            "timestamp": "Just now"
        })

        return ChatResponse(
            answer=rag_output["answer"],
            citations=rag_output["citations"],
            suggested_prompts=rag_output["suggested_prompts"],
            conversation_id=conv_id
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"RAG tutor synthesis error: {str(e)}"
        )

@app.get("/api/tutor/conversations", tags=["Tutor"])
def list_conversations(user_token: str = Depends(verify_bearer_token)):
    return {
        "conversations": [
            {
                "id": cid,
                "message_count": len(msgs),
                "last_message": msgs[-1]["text"] if msgs else ""
            }
            for cid, msgs in conversations_db.items()
        ]
    }

@app.get("/api/tutor/conversations/{conversation_id}/messages", tags=["Tutor"])
def get_conversation_messages(
    conversation_id: str,
    user_token: str = Depends(verify_bearer_token)
):
    if conversation_id not in conversations_db:
        return {"messages": []}
    return {"messages": conversations_db[conversation_id]}

@app.post("/api/ingestion/documents", response_model=IngestionJobResponse, tags=["Ingestion"])
def ingest_document(
    doc: DocumentIngestRequest,
    user_token: str = Depends(verify_bearer_token)
):
    doc_id = str(uuid.uuid4())
    job_id = str(uuid.uuid4())

    metadata = {
        "course_id": doc.course_id,
        "module_id": doc.module_id,
        "lesson_id": doc.lesson_id,
        "course_title": doc.title,
        "lesson_title": doc.title,
        "provider": doc.provider
    }

    chunks = chunker.split_text(doc.content_text, metadata)
    vector_store.add_chunks(chunks)

    job_record = {
        "job_id": job_id,
        "document_id": doc_id,
        "status": "completed",
        "chunks_created": len(chunks),
        "message": f"Successfully ingested {len(chunks)} chunks into vector index."
    }

    ingestion_jobs_db[job_id] = job_record
    return job_record

@app.get("/api/ingestion/jobs/{job_id}", tags=["Ingestion"])
def get_job_status(
    job_id: str,
    user_token: str = Depends(verify_bearer_token)
):
    if job_id not in ingestion_jobs_db:
        raise HTTPException(status_code=404, detail="Ingestion job not found")
    return ingestion_jobs_db[job_id]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
