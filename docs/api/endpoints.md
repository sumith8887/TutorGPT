# API Endpoints Specification - TutorGPT

Documenting the REST endpoints exposed by the **Python RAG Service** and **Supabase Database Service**.

---

## Python RAG Service API (`http://localhost:8000/api/rag`)

### 1. Health Check
- **Endpoint**: `GET /api/rag/health`
- **Response**:
```json
{
  "status": "healthy",
  "vector_store": {
    "total_chunks": 12,
    "vocabulary_size": 245,
    "status": "ready"
  }
}
```

### 2. Trigger Ingestion
- **Endpoint**: `POST /api/rag/ingest`
- **Response**:
```json
{
  "status": "success",
  "documents_processed": 3,
  "total_chunks_indexed": 12
}
```

### 3. Context-Aware Tutor Chat
- **Endpoint**: `POST /api/rag/chat`
- **Request Payload**:
```json
{
  "query": "What happens if learning rate alpha is too large?",
  "context": {
    "contentType": "quiz",
    "courseId": "11111111-1111-1111-1111-111111111111",
    "lessonId": "b1111111-1111-1111-1111-111111111111",
    "questionText": "What happens to gradient descent if alpha is set too large?"
  }
}
```
- **Response Payload**:
```json
{
  "answer": "💡 **Tutor Hint**: Recall that the gradient descent step update is theta := theta - alpha * grad(J). If alpha is too large, the update step takes massive jumps across the cost surface.",
  "citations": [
    {
      "id": "chunk-a1b2c3d4",
      "source": "NPTEL",
      "title": "Gradient Descent Optimization Algorithm",
      "score": 0.8924
    }
  ],
  "suggested_prompts": [
    "Can you explain the formula again?",
    "What is the difference between alpha being too large vs too small?"
  ]
}
```
