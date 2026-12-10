"""
Vector Index Manager for TutorGPT RAG.
Primary production backend: Supabase PostgreSQL with pgvector (`match_document_chunks`).
Development fallback: In-memory normalized TF-IDF index (only active when explicitly configured
or when pgvector credentials are unavailable and ALLOW_MEMORY_VECTOR_FALLBACK=true).
"""

import math
import re
from typing import List, Dict, Any, Optional

from config import settings
from services.embedding_provider import embedding_provider
from services.supabase_client import supabase_backend


class VectorIndexManager:
    def __init__(self) -> None:
        self.chunks: List[Dict[str, Any]] = []
        self.idf: Dict[str, float] = {}
        self.vocabulary: set = set()
        self.doc_vectors: List[Dict[str, float]] = []

    def active_backend(self, has_user_jwt: bool = False) -> str:
        if settings.VECTOR_STORE_BACKEND == "memory":
            return "memory_dev_fallback"
        if settings.VECTOR_STORE_BACKEND == "pgvector":
            return "pgvector"
        # Auto mode: use pgvector whenever Supabase URL + key/JWT is present
        if settings.SUPABASE_URL and (settings.has_supabase_admin or (has_user_jwt and settings.SUPABASE_PUBLISHABLE_KEY)):
            return "pgvector"
        if settings.ALLOW_MEMORY_VECTOR_FALLBACK:
            return "memory_dev_fallback"
        return "unconfigured"

    def _tokenize(self, text: str) -> List[str]:
        return re.findall(r"\w+", text.lower())

    def _build_idf(self, docs_tokens: List[List[str]]) -> None:
        num_docs = len(docs_tokens)
        if num_docs == 0:
            return

        doc_freq: Dict[str, int] = {}
        all_vocab: set = set()
        for tokens in docs_tokens:
            unique_tokens = set(tokens)
            all_vocab.update(unique_tokens)
            for token in unique_tokens:
                doc_freq[token] = doc_freq.get(token, 0) + 1

        self.vocabulary = all_vocab
        self.idf = {
            token: math.log((num_docs + 1) / (freq + 1)) + 1.0
            for token, freq in doc_freq.items()
        }

    def _text_to_vector(self, tokens: List[str]) -> Dict[str, float]:
        tf: Dict[str, int] = {}
        for t in tokens:
            tf[t] = tf.get(t, 0) + 1

        vector: Dict[str, float] = {}
        norm_sq = 0.0
        for token, count in tf.items():
            if token in self.idf:
                val = (1 + math.log(count)) * self.idf[token]
                vector[token] = val
                norm_sq += val * val

        norm = math.sqrt(norm_sq)
        if norm > 0:
            for k in vector:
                vector[k] /= norm
        return vector

    def add_chunks(self, new_chunks: List[Dict[str, Any]]) -> None:
        """Indexes new text chunks into the in-memory development fallback store."""
        if not new_chunks:
            return
        self.chunks.extend(new_chunks)
        all_tokens = [self._tokenize(chunk["text"]) for chunk in self.chunks]
        self._build_idf(all_tokens)
        self.doc_vectors = [self._text_to_vector(tokens) for tokens in all_tokens]

    def search(
        self,
        query: str,
        top_k: int = 4,
        course_id: Optional[str] = None,
        lesson_id: Optional[str] = None,
        user_jwt: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        if not query or not query.strip():
            return []

        backend = self.active_backend(has_user_jwt=bool(user_jwt))

        if backend == "pgvector":
            return self._search_pgvector(
                query=query,
                top_k=top_k,
                course_id=course_id,
                lesson_id=lesson_id,
                user_jwt=user_jwt,
            )

        if backend == "memory_dev_fallback":
            return self._search_memory(
                query=query,
                top_k=top_k,
                course_id=course_id,
                lesson_id=lesson_id,
            )

        return []

    def _search_pgvector(
        self,
        query: str,
        top_k: int,
        course_id: Optional[str],
        lesson_id: Optional[str],
        user_jwt: Optional[str],
    ) -> List[Dict[str, Any]]:
        query_emb = embedding_provider.embed_query(query)
        threshold = settings.MATCH_THRESHOLD

        # 1. Lesson + Course scoped search
        rows = supabase_backend.match_document_chunks(
            query_embedding=query_emb,
            match_threshold=threshold,
            match_count=top_k,
            course_id=course_id,
            lesson_id=lesson_id,
            user_jwt=user_jwt,
        )
        # 2. Relax to Course scope if lesson-scoped returned nothing
        if not rows and lesson_id:
            rows = supabase_backend.match_document_chunks(
                query_embedding=query_emb,
                match_threshold=threshold,
                match_count=top_k,
                course_id=course_id,
                lesson_id=None,
                user_jwt=user_jwt,
            )
        # 3. Relax to global published course scope if course-scoped returned nothing
        if not rows and course_id:
            rows = supabase_backend.match_document_chunks(
                query_embedding=query_emb,
                match_threshold=threshold,
                match_count=top_k,
                course_id=None,
                lesson_id=None,
                user_jwt=user_jwt,
            )

        formatted: List[Dict[str, Any]] = []
        for row in rows:
            meta = row.get("metadata") or {}
            formatted.append({
                "id": str(row.get("id")),
                "text": row.get("content", ""),
                "metadata": {
                    **meta,
                    "document_id": row.get("document_id"),
                    "course_id": row.get("course_id") or meta.get("course_id"),
                    "module_id": row.get("module_id") or meta.get("module_id"),
                    "lesson_id": row.get("lesson_id") or meta.get("lesson_id"),
                    "chunk_index": row.get("chunk_index", meta.get("chunk_index", 0)),
                },
                "score": round(float(row.get("similarity", 0.0)), 4),
            })
        return formatted

    def _search_memory(
        self,
        query: str,
        top_k: int,
        course_id: Optional[str],
        lesson_id: Optional[str],
    ) -> List[Dict[str, Any]]:
        if not self.chunks:
            return []

        query_tokens = self._tokenize(query)
        query_vec = self._text_to_vector(query_tokens)

        def matches_id(meta_id: Optional[str], target_id: Optional[str], aliases: List[set]) -> bool:
            if not target_id or not meta_id:
                return True
            m = str(meta_id).lower()
            t = str(target_id).lower()
            if m == t:
                return True
            return any(m in grp and t in grp for grp in aliases)

        course_aliases = [
            {"course-ml-001", "11111111-1111-1111-1111-111111111111"},
            {"course-db-002", "22222222-2222-2222-2222-222222222222"},
            {"course-dsa-003", "33333333-3333-3333-3333-333333333333"},
        ]
        lesson_aliases = [
            {"les-ml-101", "b1111111-1111-1111-1111-111111111111"},
            {"les-ml-201", "b2222222-2222-2222-2222-222222222222"},
            {"les-db-101", "b3333333-3333-3333-3333-333333333333"},
        ]

        def execute_query(apply_lesson: bool = True, apply_course: bool = True) -> List[Dict[str, Any]]:
            scored = []
            for chunk, doc_vec in zip(self.chunks, self.doc_vectors):
                meta = chunk.get("metadata", {})
                if apply_course and course_id and not matches_id(meta.get("course_id"), course_id, course_aliases):
                    continue
                if apply_lesson and lesson_id and not matches_id(meta.get("lesson_id"), lesson_id, lesson_aliases):
                    continue

                score = sum(q_val * doc_vec[tok] for tok, q_val in query_vec.items() if tok in doc_vec)
                if score > 0.01:
                    scored.append({
                        "id": chunk["id"],
                        "text": chunk["text"],
                        "metadata": meta,
                        "score": round(score, 4),
                    })
            scored.sort(key=lambda x: x["score"], reverse=True)
            return scored[:top_k]

        results = execute_query(apply_lesson=True, apply_course=True)
        if not results and lesson_id:
            results = execute_query(apply_lesson=False, apply_course=True)
        if not results and course_id:
            results = execute_query(apply_lesson=False, apply_course=False)
        return results

    def get_stats(self) -> Dict[str, Any]:
        backend = self.active_backend()
        if backend == "pgvector":
            try:
                stats = supabase_backend.get_pgvector_stats()
                stats["embedding_provider"] = embedding_provider.provider_name
                return stats
            except Exception:
                return {
                    "backend": "pgvector",
                    "total_chunks": 0,
                    "status": "degraded",
                    "embedding_provider": embedding_provider.provider_name,
                }

        return {
            "backend": backend,
            "total_chunks": len(self.chunks),
            "vocabulary_size": len(self.vocabulary),
            "embedding_provider": embedding_provider.provider_name,
            "status": "ready" if len(self.chunks) > 0 else "empty",
        }


vector_store = VectorIndexManager()
