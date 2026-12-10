from typing import Dict, Any, List, Optional
from vector_store.index_manager import vector_store
from services.llm_provider import llm_provider
from config import settings


class RAGService:
    """
    RAG Logic Engine for TutorGPT.
    Retrieves relevant course chunks from pgvector (or configured dev fallback)
    and synthesizes context-aware tutor responses without fabricating citations.
    """

    def process_chat_query(
        self,
        query: str,
        context: Optional[Dict[str, Any]] = None,
        user_jwt: Optional[str] = None,
    ) -> Dict[str, Any]:
        context = context or {}
        content_type = context.get("contentType", "general")
        course_id = context.get("courseId")
        lesson_id = context.get("lessonId")

        # Enrich retrieval query with active question/problem/topic context
        retrieval_query = query
        if context.get("questionText"):
            retrieval_query = f"{query} {context['questionText']}"
        elif context.get("problemTitle"):
            retrieval_query = f"{query} {context['problemTitle']}"
        elif context.get("topic"):
            retrieval_query = f"{query} {context['topic']}"

        top_k = settings.TOP_K_CHUNKS
        retrieved_chunks = vector_store.search(
            query=retrieval_query,
            top_k=top_k,
            course_id=course_id,
            lesson_id=lesson_id,
            user_jwt=user_jwt,
        )

        has_sources = len(retrieved_chunks) > 0
        context_texts = [c["text"] for c in retrieved_chunks]
        context_str = "\n---\n".join(context_texts) if has_sources else "No matching indexed course material found."

        answer = llm_provider.generate(
            query=query,
            retrieved_context=context_str,
            has_retrieved_sources=has_sources,
            context_type=content_type,
            meta_context=context,
        )

        citations = [
            {
                "id": c["id"],
                "source": c["metadata"].get("provider", "NPTEL"),
                "title": c["metadata"].get("document_title") or c["metadata"].get("lesson_title") or "Course Material",
                "document_id": c["metadata"].get("document_id"),
                "page_number": c["metadata"].get("page_number"),
                "chunk_index": c["metadata"].get("chunk_index"),
                "score": c["score"],
            }
            for c in retrieved_chunks
        ]

        suggested_hints = self._get_suggested_prompts(content_type, context)

        return {
            "answer": answer,
            "citations": citations,
            "suggested_prompts": suggested_hints,
            "retrieval_status": "matched" if has_sources else "no_match",
            "llm_provider": llm_provider.provider_name,
            "vector_backend": vector_store.active_backend(has_user_jwt=bool(user_jwt)),
        }

    def _get_suggested_prompts(self, content_type: str, context: Dict[str, Any]) -> List[str]:
        if content_type == "quiz":
            return [
                "Give me a conceptual hint without revealing the answer",
                "What formula or definition applies here?",
                "Why might a common mistake happen on this question?",
            ]
        if content_type in ("lesson", "video", "notes"):
            lesson_title = context.get("lessonTitle") or "this lesson"
            return [
                f"Summarize the key takeaways of {lesson_title}",
                "Explain the mathematical intuition step-by-step",
                "Give me a practical example from this topic",
            ]
        if content_type == "coding":
            return [
                "Break down the algorithm step-by-step",
                "Check my code logic and edge cases",
                "What time/space complexity should I target?",
            ]
        if content_type == "progress":
            weak = context.get("weakTopics") or []
            topic = weak[0] if weak else "my weak topics"
            return [
                f"How can I strengthen my understanding of {topic}?",
                "Build me a focused 20-minute revision plan",
                "Quiz me on my weakest concept",
            ]
        return [
            "Summarize what I should study next",
            "Explain linear regression and gradient descent",
            "Compare SQL INNER JOIN vs LEFT JOIN",
        ]


rag_service = RAGService()
