"""
TutorGPT Python RAG Service Test Suite
Verifies health, JWT auth enforcement, admin RBAC, vector retrieval,
citation honesty, quiz hint mode, document/file ingestion, and code sandbox blocker.
"""

from fastapi.testclient import TestClient
import main
from config import settings
from ingestion.ingest_data import ingest_sample_data


def _student_user():
    return {
        "id": "00000000-0000-0000-0000-000000000001",
        "email": "student@tutorgpt.edu",
        "full_name": "Test Student",
        "role": "student",
        "token": "",
    }


def _admin_user():
    return {
        "id": "00000000-0000-0000-0000-000000000002",
        "email": "admin@tutorgpt.edu",
        "full_name": "Test Admin",
        "role": "admin",
        "token": "",
    }


def _build_minimal_pdf(text: str) -> bytes:
    """Builds a valid single-page PDF containing `text` for pypdf extraction tests."""
    safe = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream = f"BT /F1 12 Tf 72 720 Td ({safe}) Tj ET".encode("latin-1")
    objs = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
        f"4 0 obj << /Length {len(stream)} >> stream\n".encode("latin-1") + stream + b"\nendstream endobj\n",
        b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    ]
    header = b"%PDF-1.4\n"
    offsets = []
    body = bytearray(header)
    for obj in objs:
        offsets.append(len(body))
        body.extend(obj)
    xref_pos = len(body)
    body.extend(f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode("latin-1"))
    for off in offsets:
        body.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
    body.extend(f"trailer << /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("latin-1"))
    return bytes(body)


def run_all_tests():
    # Use isolated memory store for deterministic offline unit tests
    settings.VECTOR_STORE_BACKEND = "memory"
    settings.SUPABASE_URL = ""
    ingest_sample_data()

    # 1. Health check & unauthenticated rejection
    with TestClient(main.app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "online"
        assert "vector_store" in body
        print("[PASS] Health endpoint OK:", body)

        res_rag_health = client.get("/api/rag/health")
        assert res_rag_health.status_code == 200
        print("[PASS] /api/rag/health alias OK")

        # Verify missing token is rejected with 401
        unauth_res = client.post("/api/tutor/chat", json={"message": "Hello"})
        assert unauth_res.status_code == 401
        print("[PASS] Unauthenticated chat request rejected (401)")

        unauth_ingest = client.post(
            "/api/ingestion/documents",
            json={"title": "Test", "course_id": "c1", "content_text": "Sample text for testing"},
        )
        assert unauth_ingest.status_code == 401
        print("[PASS] Unauthenticated ingestion rejected (401)")

    # 2. Student-authenticated routes & RBAC enforcement
    main.app.dependency_overrides[main.get_current_user] = _student_user
    try:
        with TestClient(main.app) as client:
            # Student cannot ingest documents (403)
            forbidden_res = client.post(
                "/api/ingestion/documents",
                json={
                    "title": "Unauthorized Doc",
                    "course_id": "11111111-1111-1111-1111-111111111111",
                    "content_text": "Attempted unauthorized ingestion content.",
                },
            )
            assert forbidden_res.status_code == 403
            print("[PASS] Student blocked from admin ingestion (403)")

            # Student lesson chat retrieves real citations
            chat_res = client.post(
                "/api/tutor/chat",
                json={
                    "message": "Explain linear regression and gradient descent",
                    "context": {
                        "contentType": "lesson",
                        "courseId": "11111111-1111-1111-1111-111111111111",
                        "lessonId": "b1111111-1111-1111-1111-111111111111",
                        "lessonTitle": "Introduction to Linear Regression",
                    },
                },
            )
            assert chat_res.status_code == 200
            chat_body = chat_res.json()
            assert "answer" in chat_body
            assert len(chat_body["citations"]) > 0
            assert chat_body["retrieval_status"] == "matched"
            conv_id = chat_body["conversation_id"]
            print(f"[PASS] Student Tutor Chat OK ({len(chat_body['citations'])} citations)")

            # No-match query must NOT fabricate citations
            nomatch_res = client.post(
                "/api/tutor/chat",
                json={"message": "xylophone quantum gastronomy zzz123"},
            )
            assert nomatch_res.status_code == 200
            nomatch_body = nomatch_res.json()
            assert nomatch_body["citations"] == []
            assert nomatch_body["retrieval_status"] == "no_match"
            print("[PASS] Unmatched query returns zero fabricated citations")

            # Quiz hint rule check
            quiz_res = client.post(
                "/api/tutor/chat",
                json={
                    "message": "What happens if alpha is too large?",
                    "context": {
                        "contentType": "quiz",
                        "courseId": "11111111-1111-1111-1111-111111111111",
                        "questionText": "What happens to gradient descent if alpha is too large?",
                    },
                },
            )
            assert quiz_res.status_code == 200
            assert "opt2" not in quiz_res.json()["answer"].lower()
            print("[PASS] Quiz Hint Mode avoids revealing exact option IDs")

            # Conversation history check
            hist_res = client.get("/api/tutor/conversations")
            assert hist_res.status_code == 200
            assert len(hist_res.json()["conversations"]) >= 1
            msgs_res = client.get(f"/api/tutor/conversations/{conv_id}/messages")
            assert msgs_res.status_code == 200
            assert len(msgs_res.json()["messages"]) == 2
            print("[PASS] Conversation history & message retrieval OK")

            # Code execution returns 503 blocker when sandbox is unconfigured
            settings.CODE_EXECUTION_PROVIDER = "none"
            code_res = client.post(
                "/api/code/execute",
                json={
                    "problem_id": "problem-gd-01",
                    "language": "python",
                    "source_code": "print('hello')",
                    "test_cases": [],
                },
            )
            assert code_res.status_code == 503
            print("[PASS] Unconfigured code execution returns 503 blocker (no fake execution)")
    finally:
        main.app.dependency_overrides.clear()

    # 3. Admin-authenticated ingestion routes
    main.app.dependency_overrides[main.get_current_user] = _admin_user
    try:
        with TestClient(main.app) as client:
            ingest_res = client.post(
                "/api/ingestion/documents",
                json={
                    "title": "NPTEL Database Normalization Notes",
                    "course_id": "22222222-2222-2222-2222-222222222222",
                    "provider": "NPTEL",
                    "content_text": "Third normal form (3NF) eliminates transitive functional dependencies between non-prime attributes.",
                },
            )
            assert ingest_res.status_code == 200
            ingest_body = ingest_res.json()
            assert ingest_body["status"] == "completed"
            job_id = ingest_body["job_id"]
            print(f"[PASS] Admin text ingestion OK (job={job_id}, chunks={ingest_body['chunks_created']})")

            # Multipart file upload (.md)
            upload_res = client.post(
                "/api/ingestion/upload",
                data={
                    "title": "Binary Search Trees Markdown",
                    "course_id": "33333333-3333-3333-3333-333333333333",
                    "provider": "NPTEL",
                },
                files={"file": ("bst_notes.md", b"# Binary Search Trees\nInorder traversal visits nodes in sorted order.", "text/markdown")},
            )
            assert upload_res.status_code == 200
            assert upload_res.json()["chunks_created"] >= 1
            print("[PASS] Admin multipart Markdown upload & ingestion OK")

            # Multipart PDF upload & extraction
            pdf_bytes = _build_minimal_pdf("NPTEL Lecture: Backpropagation computes gradients via chain rule.")
            pdf_upload = client.post(
                "/api/ingestion/upload",
                data={
                    "title": "Backpropagation Lecture PDF",
                    "course_id": "11111111-1111-1111-1111-111111111111",
                    "provider": "NPTEL",
                },
                files={"file": ("backprop.pdf", pdf_bytes, "application/pdf")},
            )
            assert pdf_upload.status_code == 200
            assert pdf_upload.json()["chunks_created"] >= 1
            print("[PASS] Admin multipart PDF extraction & ingestion OK")

            # Unsupported file extension rejected
            bad_upload = client.post(
                "/api/ingestion/upload",
                data={"title": "Bad", "course_id": "33333333-3333-3333-3333-333333333333"},
                files={"file": ("malware.exe", b"MZ", "application/octet-stream")},
            )
            assert bad_upload.status_code == 400
            print("[PASS] Unsupported file type rejected (400)")

            job_res = client.get(f"/api/ingestion/jobs/{job_id}")
            assert job_res.status_code == 200
            print("[PASS] Admin job status lookup OK")
    finally:
        main.app.dependency_overrides.clear()


if __name__ == "__main__":
    run_all_tests()
    print("\n[SUCCESS] ALL TUTORGPT PYTHON RAG TESTS PASSED SUCCESSFULLY!")
