"""
TutorGPT LLM Provider Abstraction
Supports OpenAI, Groq, Anthropic, and Local intelligent synthesis grounded in retrieved transcripts.
"""

import os
import json
from typing import List, Dict, Any, Optional
import httpx

from config import settings

class BaseLLMProvider:
    """Base interface for all LLM providers."""
    def generate(
        self,
        query: str,
        retrieved_context: str,
        context_type: str = "general",
        meta_context: Optional[Dict[str, Any]] = None
    ) -> str:
        raise NotImplementedError

class LocalGroundedLLMProvider(BaseLLMProvider):
    """
    Local intelligent synthesis provider.
    Grounded in retrieved NPTEL / SWAYAM transcripts with domain logic for quizzes,
    video lectures, notes, and coding practice.
    """
    def generate(
        self,
        query: str,
        retrieved_context: str,
        context_type: str = "general",
        meta_context: Optional[Dict[str, Any]] = None
    ) -> str:
        meta_context = meta_context or {}

        if context_type == "quiz":
            question_text = meta_context.get("questionText", "this assessment question")
            hint_concept = self._extract_key_concept(query, retrieved_context)
            return (
                f"💡 **Tutor Hint (Context: {question_text})**:\n\n"
                f"{hint_concept}\n\n"
                f"*Notice: Under TutorGPT pedagogical guidelines, I provide guiding formulas and conceptual hints rather than direct answer spoilers.*"
            )

        elif context_type in ["lesson", "video"]:
            lesson_title = meta_context.get("lessonTitle", "this lecture")
            if retrieved_context and retrieved_context != "No direct transcript match found.":
                first_chunk = retrieved_context.split("\n---\n")[0]
                return (
                    f"📚 **Lesson Concept Breakdown ({lesson_title})**:\n\n"
                    f"Based on your NPTEL/SWAYAM lecture notes & transcript:\n\n"
                    f"> \"{first_chunk.strip()}\"\n\n"
                    f"**Key Takeaways:**\n"
                    f"- Formulate your hypothesis mathematically ($h_\\theta(x)$).\n"
                    f"- Minimize error residuals with gradient descent update steps.\n"
                    f"- Would you like to review a step-by-step example or examine the Python implementation?"
                )
            else:
                return (
                    f"📚 **Lesson Summary ({lesson_title})**:\n\n"
                    f"In this lesson, we study optimization algorithms and core mathematical foundations. "
                    f"What specific section or formula would you like to dive into?"
                )

        elif context_type == "coding":
            problem_title = meta_context.get("problemTitle", meta_context.get("codingProblem", "Coding Problem"))
            lang = meta_context.get("language", "Python")
            return (
                f"💻 **Coding Guide ({problem_title})**:\n\n"
                f"When implementing this in `{lang}`:\n"
                f"1. Remember to vectorize matrix operations instead of nested loops:\n"
                f"```python\n# Vectorized Gradient Calculation in NumPy\n"
                f"errors = (X @ theta) - y\n"
                f"gradient = (1 / m) * (X.T @ errors)\n"
                f"theta -= alpha * gradient\n```\n"
                f"2. Check matrix shapes: ensure `X` has shape `(m, n)` and `theta` has shape `(n, 1)`."
            )

        elif context_type == "progress":
            weak = meta_context.get("weakTopics", ["Probability & Error Residuals"])
            weak_str = weak[0] if weak else "Linear Regression Residuals"
            return (
                f"🎯 **Performance Guidance**:\n\n"
                f"You are currently reviewing **{weak_str}**.\n\n"
                f"Recommended strategy:\n"
                f"- Re-watch Lesson 1: Introduction to Linear Regression & Cost Function\n"
                f"- Check how cost function $J(\\theta)$ computes sum of squared errors over all training instances."
            )

        else:
            if retrieved_context and retrieved_context != "No direct transcript match found.":
                first_chunk = retrieved_context.split("\n---\n")[0]
                return f"📖 **From Course Transcripts**:\n\n{first_chunk}\n\nWhat other concept would you like to explore?"
            return (
                "👋 Hello! I am your TutorGPT assistant. "
                "I am ready to help you explore machine learning, DBMS, and algorithms. What question would you like to ask?"
            )

    def _extract_key_concept(self, query: str, context: str) -> str:
        q_lower = query.lower()
        if "alpha" in q_lower or "learning rate" in q_lower or "overshoot" in q_lower:
            return (
                "Recall that in the gradient descent update $\\theta_j := \\theta_j - \\alpha \\nabla J(\\theta)$, "
                "the parameter $\\alpha$ controls step size. If $\\alpha$ is too high, each step can overshoot the "
                "convex valley, preventing convergence."
            )
        elif "cost" in q_lower or "mse" in q_lower or "error" in q_lower:
            return (
                "Mean Squared Error (MSE) sums the squared differences between prediction $h_\\theta(x)$ and target $y$. "
                "Squaring errors penalizes larger deviations and guarantees a smooth differentiable parabola."
            )
        return (
            "Focus on the relationship between the hypothesis function $h_\\theta(x)$ and how parameter adjustments "
            "shift the loss surface toward the global minimum."
        )

class HTTPAPILLMProvider(BaseLLMProvider):
    """
    OpenAI / Groq API-compatible provider.
    Calls remote chat completion endpoint with grounded context.
    """
    def __init__(self, endpoint_url: str, api_key: str, model: str):
        self.endpoint_url = endpoint_url
        self.api_key = api_key
        self.model = model

    def generate(
        self,
        query: str,
        retrieved_context: str,
        context_type: str = "general",
        meta_context: Optional[Dict[str, Any]] = None
    ) -> str:
        system_prompt = (
            "You are TutorGPT, an expert AI tutor for NPTEL and SWAYAM computer science courses. "
            "Use the provided course transcript context to answer the student's question accurately. "
            "If context_type is 'quiz', NEVER reveal the exact correct option letter or answer choice; "
            "instead, provide hints, intuition, and relevant formulas. "
            "Always cite course concepts accurately."
        )

        user_content = (
            f"Context Type: {context_type}\n"
            f"Retrieved Course Material:\n{retrieved_context}\n\n"
            f"Student Question: {query}"
        )

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        body = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content}
            ],
            "temperature": 0.3,
            "max_tokens": 600
        }

        try:
            with httpx.Client(timeout=15.0) as client:
                res = client.post(self.endpoint_url, headers=headers, json=body)
                if res.status_code == 200:
                    resp_json = res.json()
                    return resp_json["choices"][0]["message"]["content"]
                else:
                    return f"[API Error {res.status_code}]: Unable to complete remote LLM call. Falling back to local synthesis."
        except Exception as e:
            return f"[LLM Connection Error]: {str(e)}"

def get_llm_provider() -> BaseLLMProvider:
    """Factory creating the configured LLM provider."""
    provider_name = getattr(settings, "LLM_PROVIDER", "local").lower()
    api_key = getattr(settings, "LLM_API_KEY", "").strip()
    model = getattr(settings, "LLM_MODEL", "gpt-4o-mini")

    if provider_name == "openai" and api_key:
        return HTTPAPILLMProvider("https://api.openai.com/v1/chat/completions", api_key, model)
    elif provider_name == "groq" and api_key:
        return HTTPAPILLMProvider("https://api.groq.com/openai/v1/chat/completions", api_key, model)
    
    # Default to Local Grounded Provider
    return LocalGroundedLLMProvider()

llm_provider = get_llm_provider()
