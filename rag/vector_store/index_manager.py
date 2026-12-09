import math
import re
from typing import List, Dict, Any, Optional

class VectorIndexManager:
    """
    In-Memory Vector Search Engine & Index Manager for TutorGPT RAG.
    Supports normalized TF-IDF vector embeddings with sub-linear TF scaling
    and Metadata-Filtered Top-K Cosine Similarity Search.
    """
    def __init__(self):
        self.chunks: List[Dict[str, Any]] = []
        self.idf: Dict[str, float] = {}
        self.vocabulary: set = set()
        self.doc_vectors: List[Dict[str, float]] = []

    def _tokenize(self, text: str) -> List[str]:
        return re.findall(r'\w+', text.lower())

    def _build_idf(self, docs_tokens: List[List[str]]):
        num_docs = len(docs_tokens)
        if num_docs == 0:
            return

        doc_freq = {}
        all_vocab = set()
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
        tf = {}
        for t in tokens:
            tf[t] = tf.get(t, 0) + 1

        vector = {}
        norm_sq = 0.0
        for token, count in tf.items():
            if token in self.idf:
                val = (1 + math.log(count)) * self.idf[token]
                vector[token] = val
                norm_sq += val * val

        # Normalize vector
        norm = math.sqrt(norm_sq)
        if norm > 0:
            for k in vector:
                vector[k] /= norm

        return vector

    def add_chunks(self, new_chunks: List[Dict[str, Any]]):
        """
        Indexes new text chunks into vector store.
        """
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
        lesson_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Cosine similarity search filtered by course_id or lesson_id with alias resolution.
        """
        if not self.chunks or not query.strip():
            return []

        query_tokens = self._tokenize(query)
        query_vec = self._text_to_vector(query_tokens)

        def matches_course(meta_cid: Optional[str], target_cid: Optional[str]) -> bool:
            if not target_cid or not meta_cid:
                return True
            m = str(meta_cid).lower()
            t = str(target_cid).lower()
            if m == t:
                return True
            aliases = [
                {'course-ml-001', '11111111-1111-1111-1111-111111111111'},
                {'course-db-002', '22222222-2222-2222-2222-222222222222'},
                {'course-dsa-003', '33333333-3333-3333-3333-333333333333'},
            ]
            for group in aliases:
                if m in group and t in group:
                    return True
            return False

        def matches_lesson(meta_lid: Optional[str], target_lid: Optional[str]) -> bool:
            if not target_lid or not meta_lid:
                return True
            m = str(meta_lid).lower()
            t = str(target_lid).lower()
            if m == t:
                return True
            aliases = [
                {'les-ml-101', 'b1111111-1111-1111-1111-111111111111'},
                {'les-ml-201', 'b2222222-2222-2222-2222-222222222222'},
                {'les-db-101', 'b3333333-3333-3333-3333-333333333333'},
            ]
            for group in aliases:
                if m in group and t in group:
                    return True
            return False

        def execute_query(apply_lesson: bool = True, apply_course: bool = True) -> List[Dict[str, Any]]:
            scored = []
            for chunk, doc_vec in zip(self.chunks, self.doc_vectors):
                meta = chunk.get("metadata", {})
                if apply_course and course_id and not matches_course(meta.get("course_id"), course_id):
                    continue
                if apply_lesson and lesson_id and not matches_lesson(meta.get("lesson_id"), lesson_id):
                    continue

                score = 0.0
                for token, q_val in query_vec.items():
                    if token in doc_vec:
                        score += q_val * doc_vec[token]

                if score > 0.01:
                    scored.append({
                        "id": chunk["id"],
                        "text": chunk["text"],
                        "metadata": meta,
                        "score": round(score, 4)
                    })
            scored.sort(key=lambda x: x["score"], reverse=True)
            return scored[:top_k]

        # 1. Try strict search (course + lesson)
        results = execute_query(apply_lesson=True, apply_course=True)
        if not results and lesson_id:
            # 2. Relax lesson filter to course level
            results = execute_query(apply_lesson=False, apply_course=True)
        if not results and course_id:
            # 3. Fallback to global search across all course transcripts
            results = execute_query(apply_lesson=False, apply_course=False)

        return results

    def get_stats(self) -> Dict[str, Any]:
        return {
            "total_chunks": len(self.chunks),
            "vocabulary_size": len(self.vocabulary),
            "status": "ready" if len(self.chunks) > 0 else "empty"
        }

vector_store = VectorIndexManager()
