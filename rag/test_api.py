"""
TutorGPT Python RAG Service Test Suite
Verifies API endpoints, vector retrieval, and context-aware chat generation.
"""

from fastapi.testclient import TestClient
import main

client = TestClient(main.app)

def run_all_tests():
    with TestClient(main.app) as client:
        # 1. Health
        res = client.get("/health")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "online"
        print("[PASS] Health endpoint OK:", body)

        # 2. Chat
        payload = {
            "message": "Explain linear regression and gradient descent",
            "context": {
                "contentType": "lesson",
                "courseId": "course-ml-101",
                "lessonId": "les-ml-101-1",
                "lessonTitle": "Introduction to Linear Regression"
            }
        }
        res = client.post("/api/tutor/chat", json=payload)
        assert res.status_code == 200
        body = res.json()
        assert "answer" in body
        assert len(body["citations"]) > 0
        print(f"[PASS] Tutor Chat OK with {len(body['citations'])} semantic citations.")

        # 3. Ingestion
        payload = {
            "title": "NPTEL Database Normalization Notes",
            "course_id": "course-dbms-201",
            "provider": "NPTEL",
            "content_text": "Third normal form (3NF) is a database schema design approach that eliminates transitive functional dependencies."
        }
        res = client.post("/api/ingestion/documents", json=payload)
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "completed"
        job_id = body["job_id"]
        print(f"[PASS] Document Ingest OK. Job {job_id}, Chunks: {body['chunks_created']}")

        # 4. Job status
        res_status = client.get(f"/api/ingestion/jobs/{job_id}")
        assert res_status.status_code == 200
        print("[PASS] Job Status OK")

        # 5. History
        res = client.get("/api/tutor/conversations")
        assert res.status_code == 200
        convs = res.json()["conversations"]
        print(f"[PASS] Conversations history OK ({len(convs)} active sessions)")

if __name__ == "__main__":
    run_all_tests()
    print("\n[SUCCESS] ALL TUTORGPT PYTHON RAG TESTS PASSED SUCCESSFULLY!")
