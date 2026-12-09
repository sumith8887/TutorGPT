from typing import Dict, Any, List, Optional
from vector_store.index_manager import vector_store
from services.llm_provider import llm_provider
from config import settings

class RAGService:
    """
    RAG Logic Engine for TutorGPT.
    Retrieves context from NPTEL/SWAYAM transcripts and generates context-aware tutor responses
    using the configured LLM provider abstraction.
    """

    def process_chat_query(
        self,
        query: str,
        context: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        context = context or {}
        content_type = context.get("contentType", "general")
        course_id = context.get("courseId")
        lesson_id = context.get("lessonId")

        # 1. Vector Search for Relevant Transcripts / Notes
        top_k = getattr(settings, "TOP_K_CHUNKS", 3)
        retrieved_chunks = vector_store.search(
            query=query,
            top_k=top_k,
            course_id=course_id,
            lesson_id=lesson_id
        )

        context_texts = [c["text"] for c in retrieved_chunks]
        context_str = "\n---\n".join(context_texts) if context_texts else "No direct transcript match found."

        # 2. Generate Answer via Configured LLM Provider
        answer = llm_provider.generate(
            query=query,
            retrieved_context=context_str,
            context_type=content_type,
            meta_context=context
        )

        # 3. Dynamic suggested follow-ups
        suggested_hints = self._get_suggested_prompts(content_type)

        return {
            "answer": answer,
            "citations": [
                {
                    "id": c["id"],
                    "source": c["metadata"].get("provider", "NPTEL"),
                    "title": c["metadata"].get("lesson_title", "Lecture Transcript"),
                    "score": c["score"]
                }
                for c in retrieved_chunks
            ],
            "suggested_prompts": suggested_hints
        }

    def _get_suggested_prompts(self, content_type: str) -> List[str]:
        if content_type == "quiz":
            return [
                "Can you explain the formula again?",
                "What is the difference between alpha being too large vs too small?",
                "Show me a practice example"
            ]
        elif content_type in ["lesson", "video", "notes"]:
            return [
                "Explain the math step-by-step",
                "Give me a real-world python code snippet",
                "Summarize key takeaways"
            ]
        elif content_type == "coding":
            return [
                "How do I set up matrix multiplication in NumPy?",
                "What is the derivative of the cost function?",
                "Debug my loop structure"
            ]
        elif content_type == "progress":
            return [
                "Why am I struggling with this topic?",
                "What should I study next?",
                "Give me a 10-minute revision plan"
            ]
        return [
            "Summarize linear regression",
            "Explain SQL JOIN types",
            "What is Gradient Descent?"
        ]

rag_service = RAGService()
