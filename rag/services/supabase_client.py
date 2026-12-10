"""
Lightweight HTTP client for Supabase Auth verification, PostgREST CRUD, and pgvector RPCs.
Uses server-side service role credentials for admin/vector indexing operations and
verifies caller JWTs directly against Supabase GoTrue.
"""

from typing import Any, Dict, List, Optional
import time
import httpx

from config import settings


class SupabaseBackendClient:
    def __init__(self) -> None:
        self.timeout = httpx.Timeout(12.0)

    def _admin_headers(self) -> Dict[str, str]:
        key = settings.SUPABASE_SERVICE_ROLE_KEY
        return {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    def _user_headers(self, user_jwt: str) -> Dict[str, str]:
        api_key = settings.SUPABASE_PUBLISHABLE_KEY or settings.SUPABASE_SERVICE_ROLE_KEY
        return {
            "apikey": api_key,
            "Authorization": f"Bearer {user_jwt}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    def verify_user_jwt(self, token: str) -> Optional[Dict[str, Any]]:
        """
        Verifies a Supabase access token via GoTrue `/auth/v1/user` and fetches
        the authoritative role from `public.profiles`.
        """
        if not settings.has_supabase_auth:
            return None

        api_key = settings.SUPABASE_PUBLISHABLE_KEY or settings.SUPABASE_SERVICE_ROLE_KEY
        try:
            with httpx.Client(timeout=self.timeout) as client:
                res = client.get(
                    f"{settings.SUPABASE_URL}/auth/v1/user",
                    headers={
                        "apikey": api_key,
                        "Authorization": f"Bearer {token}",
                    },
                )
                if res.status_code != 200:
                    return None
                auth_user = res.json()
                user_id = auth_user.get("id")
                if not user_id:
                    return None

                # Fetch authoritative profile role using caller's JWT (RLS allows own profile)
                # or service role key if configured.
                headers = self._admin_headers() if settings.has_supabase_admin else self._user_headers(token)
                prof_res = client.get(
                    f"{settings.SUPABASE_URL}/rest/v1/profiles",
                    headers=headers,
                    params={"id": f"eq.{user_id}", "select": "id,email,full_name,role"},
                )
                role = "student"
                full_name = auth_user.get("user_metadata", {}).get("full_name", "")
                if prof_res.status_code == 200:
                    rows = prof_res.json()
                    if rows:
                        role = rows[0].get("role", "student")
                        full_name = rows[0].get("full_name") or full_name

                return {
                    "id": user_id,
                    "email": auth_user.get("email", ""),
                    "full_name": full_name,
                    "role": role,
                    "token": token,
                }
        except Exception:
            return None

    def match_document_chunks(
        self,
        query_embedding: List[float],
        match_threshold: float,
        match_count: int,
        course_id: Optional[str] = None,
        lesson_id: Optional[str] = None,
        user_jwt: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        if not settings.SUPABASE_URL:
            return []

        headers = (
            self._admin_headers()
            if settings.has_supabase_admin
            else (self._user_headers(user_jwt) if user_jwt else None)
        )
        if not headers:
            return []

        vec_literal = "[" + ",".join(f"{x:.6f}" for x in query_embedding) + "]"
        payload = {
            "query_embedding": vec_literal,
            "match_threshold": match_threshold,
            "match_count": match_count,
            "filter_course_id": course_id if self._is_uuid(course_id) else None,
            "filter_lesson_id": lesson_id if self._is_uuid(lesson_id) else None,
        }

        with httpx.Client(timeout=self.timeout) as client:
            res = client.post(
                f"{settings.SUPABASE_URL}/rest/v1/rpc/match_document_chunks",
                headers=headers,
                json=payload,
            )
            res.raise_for_status()
            return res.json()

    def find_document_by_hash(self, content_hash: str, course_id: Optional[str]) -> Optional[Dict[str, Any]]:
        if not settings.has_supabase_admin:
            return None
        params: Dict[str, str] = {"content_hash": f"eq.{content_hash}", "select": "id,title,status"}
        if self._is_uuid(course_id):
            params["course_id"] = f"eq.{course_id}"
        with httpx.Client(timeout=self.timeout) as client:
            res = client.get(
                f"{settings.SUPABASE_URL}/rest/v1/documents",
                headers=self._admin_headers(),
                params=params,
            )
            if res.status_code == 200 and res.json():
                return res.json()[0]
        return None

    def create_document_and_job(
        self,
        title: str,
        course_id: Optional[str],
        module_id: Optional[str],
        lesson_id: Optional[str],
        provider: str,
        file_type: str,
        content_hash: str,
        uploaded_by: Optional[str],
        page_count: Optional[int] = None,
        file_path: Optional[str] = None,
        user_jwt: Optional[str] = None,
    ) -> Dict[str, Any]:
        headers = self._admin_headers() if settings.has_supabase_admin else self._user_headers(user_jwt or "")
        doc_payload: Dict[str, Any] = {
            "title": title,
            "course_id": course_id if self._is_uuid(course_id) else None,
            "module_id": module_id if self._is_uuid(module_id) else None,
            "lesson_id": lesson_id if self._is_uuid(lesson_id) else None,
            "provider": provider,
            "file_type": file_type,
            "file_path": file_path,
            "status": "processing",
            "content_hash": content_hash,
            "uploaded_by": uploaded_by if self._is_uuid(uploaded_by) else None,
            "page_count": page_count,
        }
        with httpx.Client(timeout=self.timeout) as client:
            doc_res = client.post(
                f"{settings.SUPABASE_URL}/rest/v1/documents",
                headers=headers,
                json=doc_payload,
            )
            doc_res.raise_for_status()
            doc = doc_res.json()[0]

            job_res = client.post(
                f"{settings.SUPABASE_URL}/rest/v1/ingestion_jobs",
                headers=headers,
                json={
                    "document_id": doc["id"],
                    "status": "processing",
                    "chunks_created": 0,
                },
            )
            job_res.raise_for_status()
            job = job_res.json()[0]
            return {"document": doc, "job": job}

    def insert_document_chunks(
        self,
        document_id: str,
        chunks: List[Dict[str, Any]],
        embeddings: List[List[float]],
        user_jwt: Optional[str] = None,
    ) -> int:
        headers = self._admin_headers() if settings.has_supabase_admin else self._user_headers(user_jwt or "")
        rows = []
        for idx, (chunk, emb) in enumerate(zip(chunks, embeddings)):
            meta = chunk.get("metadata", {})
            course_id = meta.get("course_id")
            module_id = meta.get("module_id")
            lesson_id = meta.get("lesson_id")
            rows.append({
                "document_id": document_id,
                "course_id": course_id if self._is_uuid(course_id) else None,
                "module_id": module_id if self._is_uuid(module_id) else None,
                "lesson_id": lesson_id if self._is_uuid(lesson_id) else None,
                "content": chunk["text"],
                "chunk_index": meta.get("chunk_index", idx),
                "embedding": "[" + ",".join(f"{x:.6f}" for x in emb) + "]",
                "metadata": meta,
            })

        with httpx.Client(timeout=httpx.Timeout(30.0)) as client:
            for i in range(0, len(rows), 50):
                batch = rows[i : i + 50]
                res = client.post(
                    f"{settings.SUPABASE_URL}/rest/v1/document_chunks",
                    headers=headers,
                    json=batch,
                )
                res.raise_for_status()
        return len(rows)

    def complete_ingestion_job(
        self,
        document_id: str,
        job_id: str,
        status_str: str,
        chunks_created: int = 0,
        error_message: Optional[str] = None,
        user_jwt: Optional[str] = None,
    ) -> None:
        headers = self._admin_headers() if settings.has_supabase_admin else self._user_headers(user_jwt or "")
        with httpx.Client(timeout=self.timeout) as client:
            client.patch(
                f"{settings.SUPABASE_URL}/rest/v1/documents",
                headers=headers,
                params={"id": f"eq.{document_id}"},
                json={"status": "completed" if status_str == "completed" else "failed"},
            )
            client.patch(
                f"{settings.SUPABASE_URL}/rest/v1/ingestion_jobs",
                headers=headers,
                params={"id": f"eq.{job_id}"},
                json={
                    "status": status_str,
                    "chunks_created": chunks_created,
                    "error_message": error_message,
                    "updated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                },
            )

    def get_ingestion_job(self, job_id: str, user_jwt: Optional[str] = None) -> Optional[Dict[str, Any]]:
        headers = self._admin_headers() if settings.has_supabase_admin else self._user_headers(user_jwt or "")
        with httpx.Client(timeout=self.timeout) as client:
            res = client.get(
                f"{settings.SUPABASE_URL}/rest/v1/ingestion_jobs",
                headers=headers,
                params={"id": f"eq.{job_id}", "select": "*"},
            )
            if res.status_code == 200 and res.json():
                return res.json()[0]
        return None

    def list_documents_with_jobs(self, user_jwt: Optional[str] = None) -> List[Dict[str, Any]]:
        headers = self._admin_headers() if settings.has_supabase_admin else self._user_headers(user_jwt or "")
        with httpx.Client(timeout=self.timeout) as client:
            res = client.get(
                f"{settings.SUPABASE_URL}/rest/v1/documents",
                headers=headers,
                params={"select": "*,ingestion_jobs(*)", "order": "created_at.desc", "limit": "50"},
            )
            if res.status_code == 200:
                return res.json()
        return []

    def get_pgvector_stats(self, user_jwt: Optional[str] = None) -> Dict[str, Any]:
        headers = self._admin_headers() if settings.has_supabase_admin else (self._user_headers(user_jwt) if user_jwt else None)
        if not headers:
            return {"backend": "pgvector", "total_chunks": 0, "status": "unconfigured"}
        hdrs = {**headers, "Prefer": "count=exact"}
        with httpx.Client(timeout=self.timeout) as client:
            res = client.get(
                f"{settings.SUPABASE_URL}/rest/v1/document_chunks",
                headers=hdrs,
                params={"select": "id", "limit": "1"},
            )
            if res.status_code in (200, 206):
                cr = res.headers.get("content-range", "0/0")
                total = int(cr.split("/")[-1]) if "/" in cr and cr.split("/")[-1].isdigit() else 0
                return {"backend": "pgvector", "total_chunks": total, "status": "ready" if total > 0 else "empty"}
        return {"backend": "pgvector", "total_chunks": 0, "status": "error"}

    def save_tutor_turn(
        self,
        user_id: str,
        conversation_id: Optional[str],
        course_id: Optional[str],
        title: str,
        user_message: str,
        tutor_message: str,
        context_snapshot: Dict[str, Any],
        citations: List[Dict[str, Any]],
        suggested_prompts: List[str],
        user_jwt: Optional[str] = None,
    ) -> Optional[str]:
        headers = self._admin_headers() if settings.has_supabase_admin else (self._user_headers(user_jwt) if user_jwt else None)
        if not headers or not self._is_uuid(user_id):
            return None

        now_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        with httpx.Client(timeout=self.timeout) as client:
            conv_id = conversation_id if self._is_uuid(conversation_id) else None
            if conv_id:
                check = client.get(
                    f"{settings.SUPABASE_URL}/rest/v1/tutor_conversations",
                    headers=headers,
                    params={"id": f"eq.{conv_id}", "user_id": f"eq.{user_id}", "select": "id"},
                )
                if check.status_code != 200 or not check.json():
                    conv_id = None

            if not conv_id:
                create_res = client.post(
                    f"{settings.SUPABASE_URL}/rest/v1/tutor_conversations",
                    headers=headers,
                    json={
                        "user_id": user_id,
                        "course_id": course_id if self._is_uuid(course_id) else None,
                        "title": title[:120],
                        "context_snapshot": context_snapshot,
                        "updated_at": now_iso,
                    },
                )
                create_res.raise_for_status()
                conv_id = create_res.json()[0]["id"]
            else:
                client.patch(
                    f"{settings.SUPABASE_URL}/rest/v1/tutor_conversations",
                    headers=headers,
                    params={"id": f"eq.{conv_id}", "user_id": f"eq.{user_id}"},
                    json={"updated_at": now_iso, "context_snapshot": context_snapshot},
                )

            msg_res = client.post(
                f"{settings.SUPABASE_URL}/rest/v1/tutor_messages",
                headers=headers,
                json=[
                    {
                        "conversation_id": conv_id,
                        "sender": "user",
                        "text": user_message,
                        "context_snapshot": context_snapshot,
                        "citations": [],
                        "suggested_prompts": [],
                    },
                    {
                        "conversation_id": conv_id,
                        "sender": "tutor",
                        "text": tutor_message,
                        "context_snapshot": context_snapshot,
                        "citations": citations,
                        "suggested_prompts": suggested_prompts,
                    },
                ],
            )
            msg_res.raise_for_status()
            return conv_id

    def list_conversations(self, user_id: str, user_jwt: Optional[str] = None) -> List[Dict[str, Any]]:
        headers = self._admin_headers() if settings.has_supabase_admin else (self._user_headers(user_jwt) if user_jwt else None)
        if not headers or not self._is_uuid(user_id):
            return []
        with httpx.Client(timeout=self.timeout) as client:
            res = client.get(
                f"{settings.SUPABASE_URL}/rest/v1/tutor_conversations",
                headers=headers,
                params={"user_id": f"eq.{user_id}", "order": "updated_at.desc", "limit": "25", "select": "*"},
            )
            if res.status_code == 200:
                return res.json()
        return []

    def get_conversation_messages(self, user_id: str, conversation_id: str, user_jwt: Optional[str] = None) -> List[Dict[str, Any]]:
        headers = self._admin_headers() if settings.has_supabase_admin else (self._user_headers(user_jwt) if user_jwt else None)
        if not headers or not self._is_uuid(user_id) or not self._is_uuid(conversation_id):
            return []
        with httpx.Client(timeout=self.timeout) as client:
            # Verify ownership
            conv_res = client.get(
                f"{settings.SUPABASE_URL}/rest/v1/tutor_conversations",
                headers=headers,
                params={"id": f"eq.{conversation_id}", "user_id": f"eq.{user_id}", "select": "id"},
            )
            if conv_res.status_code != 200 or not conv_res.json():
                return []
            res = client.get(
                f"{settings.SUPABASE_URL}/rest/v1/tutor_messages",
                headers=headers,
                params={"conversation_id": f"eq.{conversation_id}", "order": "timestamp.asc", "select": "*"},
            )
            if res.status_code == 200:
                return res.json()
        return []

    @staticmethod
    def _is_uuid(val: Optional[str]) -> bool:
        if not val or not isinstance(val, str):
            return False
        import re
        return bool(re.match(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", val, re.I))


supabase_backend = SupabaseBackendClient()
