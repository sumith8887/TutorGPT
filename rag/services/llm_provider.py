"""
TutorGPT LLM Provider Abstraction
Supports OpenAI, Groq, Google Gemini, Anthropic, and an explicit Local Development Fallback.
Includes timeouts, bounded retries, pedagogical quiz rules, and strict citation honesty.
"""

import time
from typing import Dict, Any, Optional
import httpx

from config import settings


class LLMProviderError(Exception):
    pass


class BaseLLMProvider:
    provider_name: str = "base"

    def generate(
        self,
        query: str,
        retrieved_context: str,
        has_retrieved_sources: bool = False,
        context_type: str = "general",
        meta_context: Optional[Dict[str, Any]] = None,
    ) -> str:
        raise NotImplementedError


def _build_system_prompt(context_type: str, has_retrieved_sources: bool) -> str:
    base = (
        "You are TutorGPT, an expert AI tutor for NPTEL and SWAYAM computer science and engineering courses. "
        "Be accurate, concise, and pedagogical. "
    )
    if has_retrieved_sources:
        base += (
            "Ground your explanation in the retrieved course material provided below. "
            "Do not invent facts, formulas, timestamps, or source titles not present in the retrieved material. "
        )
    else:
        base += (
            "No matching course documents or lecture transcripts were retrieved for this query. "
            "Explicitly state at the start that no direct course material was found in the indexed repository, "
            "and do NOT fabricate source citations or lecture references. "
        )

    if context_type == "quiz":
        base += (
            "PEDAGOGICAL QUIZ RULE: The student is actively taking a quiz. "
            "NEVER reveal the exact correct option letter, option number, or verbatim winning answer choice. "
            "Instead, provide conceptual hints, guiding intuition, and relevant formulas so the student can reason it out."
        )
    elif context_type == "coding":
        base += (
            "The student is working on a coding exercise. Explain the algorithmic approach, matrix/array shapes, "
            "complexity, and edge cases clearly without dumping an unrequested full copy-paste solution if debugging."
        )
    elif context_type == "progress":
        base += (
            "The student is reviewing weak topics and progress analytics. Provide a focused revision plan, "
            "explain common misconceptions for the weak topics, and suggest concrete next steps."
        )
    return base


def _build_user_prompt(
    query: str,
    retrieved_context: str,
    context_type: str,
    meta_context: Dict[str, Any],
) -> str:
    ctx_lines = [f"Active Page Context Type: {context_type}"]
    if meta_context.get("courseTitle"):
        ctx_lines.append(f"Course: {meta_context['courseTitle']}")
    if meta_context.get("moduleTitle"):
        ctx_lines.append(f"Module: {meta_context['moduleTitle']}")
    if meta_context.get("lessonTitle"):
        ctx_lines.append(f"Lesson: {meta_context['lessonTitle']}")
    if meta_context.get("topic"):
        ctx_lines.append(f"Topic: {meta_context['topic']}")
    if meta_context.get("questionText"):
        ctx_lines.append(f"Quiz Question: {meta_context['questionText']}")
    if meta_context.get("problemTitle"):
        ctx_lines.append(f"Coding Problem: {meta_context['problemTitle']} (Language: {meta_context.get('language', 'Python')})")
    if meta_context.get("userCode"):
        ctx_lines.append(f"Student Code Snippet:\n```\n{str(meta_context['userCode'])[:1500]}\n```")
    if meta_context.get("weakTopics"):
        ctx_lines.append(f"Weak Topics: {', '.join(meta_context['weakTopics'])}")

    context_header = "\n".join(ctx_lines)
    return (
        f"{context_header}\n\n"
        f"Retrieved Course Material:\n{retrieved_context}\n\n"
        f"Student Question: {query}"
    )


class LocalGroundedLLMProvider(BaseLLMProvider):
    """
    Explicit Development Fallback synthesis provider.
    Used ONLY when LLM_PROVIDER='local' or no external LLM API key is configured.
    Clearly labels itself when no external LLM is configured and never fabricates citations.
    """
    provider_name = "local_dev_fallback"

    def generate(
        self,
        query: str,
        retrieved_context: str,
        has_retrieved_sources: bool = False,
        context_type: str = "general",
        meta_context: Optional[Dict[str, Any]] = None,
    ) -> str:
        meta_context = meta_context or {}
        notice_no_source = (
            ""
            if has_retrieved_sources
            else "*Note: No matching indexed course material was retrieved for this query.*\n\n"
        )

        if context_type == "quiz":
            question_text = meta_context.get("questionText", "this assessment question")
            hint_concept = self._extract_key_concept(query, retrieved_context, has_retrieved_sources)
            return (
                f"{notice_no_source}"
                f"💡 **Tutor Hint (Context: {question_text})**:\n\n"
                f"{hint_concept}\n\n"
                f"*TutorGPT Quiz Guideline: Guiding formulas and intuition are provided without revealing the exact answer.*"
            )

        if context_type in ("lesson", "video", "notes"):
            lesson_title = meta_context.get("lessonTitle", "this lecture")
            if has_retrieved_sources:
                first_chunk = retrieved_context.split("\n---\n")[0].strip()
                return (
                    f"📚 **From Indexed Course Material ({lesson_title})**:\n\n"
                    f"> \"{first_chunk}\"\n\n"
                    f"Ask a specific follow-up about a formula, step, or implementation detail from this excerpt."
                )
            return (
                f"{notice_no_source}"
                f"📚 **Lesson Study Guidance ({lesson_title})**:\n\n"
                f"Upload or ingest lecture transcripts/notes for this lesson to enable grounded RAG excerpts. "
                f"What specific concept would you like to discuss?"
            )

        if context_type == "coding":
            problem_title = meta_context.get("problemTitle", meta_context.get("codingProblem", "Coding Problem"))
            lang = meta_context.get("language", "Python")
            excerpt = f"\n\n**Relevant Course Excerpt:**\n> \"{retrieved_context.split(chr(10) + '---' + chr(10))[0].strip()}\"" if has_retrieved_sources else ""
            return (
                f"{notice_no_source}"
                f"💻 **Coding Guidance ({problem_title} — `{lang}`)**:\n\n"
                f"1. Verify input/output dimensions and data types before applying operations.\n"
                f"2. Break the formula into intermediate variables so you can inspect shapes and values.\n"
                f"3. Test with the smallest sample input case first."
                f"{excerpt}"
            )

        if context_type == "progress":
            weak = meta_context.get("weakTopics") or ["your flagged topics"]
            weak_str = ", ".join(weak[:3])
            return (
                f"{notice_no_source}"
                f"🎯 **Revision Plan for {weak_str}**:\n\n"
                f"1. Revisit the corresponding lecture notes and work through the core definitions.\n"
                f"2. Review missed quiz explanations to pinpoint conceptual gaps.\n"
                f"3. Retake a short practice check once you can derive the key equations from memory."
            )

        if has_retrieved_sources:
            first_chunk = retrieved_context.split("\n---\n")[0].strip()
            return f"📖 **From Indexed Course Material**:\n\n> \"{first_chunk}\"\n\nWhat would you like to explore further?"

        return (
            f"{notice_no_source}"
            "I am your TutorGPT assistant. Ask about a course concept, quiz question, or coding problem. "
            "Configure `LLM_PROVIDER` and `LLM_API_KEY` on the backend for full generative AI responses."
        )

    def _extract_key_concept(self, query: str, context: str, has_sources: bool) -> str:
        combined = f"{query} {context if has_sources else ''}".lower()
        if "alpha" in combined or "learning rate" in combined or "overshoot" in combined:
            return (
                "Consider the gradient descent update $\\theta_j := \\theta_j - \\alpha \\nabla J(\\theta)$. "
                "The learning rate $\\alpha$ scales every step. Think about what happens to step size and "
                "convergence when $\\alpha$ is much larger than the curvature of the cost surface."
            )
        if "cost" in combined or "mse" in combined or "mean squared" in combined:
            return (
                "Think about how regression measures prediction error across continuous target values: "
                "the standard objective squares residuals $(h_\\theta(x) - y)^2$ so larger errors carry heavier penalty "
                "and the objective stays smooth and differentiable."
            )
        if "join" in combined or "sql" in combined or "normal" in combined:
            return (
                "Compare which rows are preserved when join predicates fail to match: inner joins keep only matching pairs, "
                "whereas outer joins preserve unmatched rows from one or both relations with NULL padding."
            )
        if has_sources:
            return f"Review this excerpt from your course material:\n> \"{context.split(chr(10) + '---' + chr(10))[0].strip()}\""
        return "Identify the key variables, constraints, and definitions stated in the question stem before eliminating options."


class OpenAICompatibleLLMProvider(BaseLLMProvider):
    """Supports OpenAI and Groq chat completions endpoints with retries and timeout handling."""

    def __init__(self, provider_name: str, endpoint_url: str, api_key: str, model: str) -> None:
        self.provider_name = provider_name
        self.endpoint_url = endpoint_url
        self.api_key = api_key
        self.model = model

    def generate(
        self,
        query: str,
        retrieved_context: str,
        has_retrieved_sources: bool = False,
        context_type: str = "general",
        meta_context: Optional[Dict[str, Any]] = None,
    ) -> str:
        meta_context = meta_context or {}
        system_prompt = _build_system_prompt(context_type, has_retrieved_sources)
        user_content = _build_user_prompt(query, retrieved_context, context_type, meta_context)

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        body = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content},
            ],
            "temperature": 0.3,
            "max_tokens": 700,
        }

        last_err: Optional[Exception] = None
        for attempt in range(settings.LLM_MAX_RETRIES + 1):
            try:
                with httpx.Client(timeout=httpx.Timeout(settings.LLM_TIMEOUT_SECONDS)) as client:
                    res = client.post(self.endpoint_url, headers=headers, json=body)
                if res.status_code == 200:
                    data = res.json()
                    return data["choices"][0]["message"]["content"].strip()
                if res.status_code in (429, 500, 502, 503, 504) and attempt < settings.LLM_MAX_RETRIES:
                    time.sleep(0.6 * (attempt + 1))
                    continue
                raise LLMProviderError(f"LLM provider returned HTTP {res.status_code}.")
            except (httpx.TimeoutException, httpx.RequestError) as exc:
                last_err = exc
                if attempt < settings.LLM_MAX_RETRIES:
                    time.sleep(0.6 * (attempt + 1))
                    continue
                raise LLMProviderError("LLM provider request timed out or failed to connect.") from exc

        raise LLMProviderError("LLM generation failed.") from last_err


class GeminiLLMProvider(BaseLLMProvider):
    """Google Gemini REST API provider."""
    provider_name = "gemini"

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model or "gemini-2.0-flash"

    def generate(
        self,
        query: str,
        retrieved_context: str,
        has_retrieved_sources: bool = False,
        context_type: str = "general",
        meta_context: Optional[Dict[str, Any]] = None,
    ) -> str:
        meta_context = meta_context or {}
        system_prompt = _build_system_prompt(context_type, has_retrieved_sources)
        user_content = _build_user_prompt(query, retrieved_context, context_type, meta_context)

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
        body = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_content}]}],
            "generationConfig": {"temperature": 0.3, "maxOutputTokens": 700},
        }

        for attempt in range(settings.LLM_MAX_RETRIES + 1):
            try:
                with httpx.Client(timeout=httpx.Timeout(settings.LLM_TIMEOUT_SECONDS)) as client:
                    res = client.post(url, json=body)
                if res.status_code == 200:
                    data = res.json()
                    candidates = data.get("candidates") or []
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        if parts:
                            return str(parts[0].get("text", "")).strip()
                    raise LLMProviderError("Empty response from Gemini.")
                if res.status_code in (429, 500, 502, 503, 504) and attempt < settings.LLM_MAX_RETRIES:
                    time.sleep(0.6 * (attempt + 1))
                    continue
                raise LLMProviderError(f"Gemini API returned HTTP {res.status_code}.")
            except (httpx.TimeoutException, httpx.RequestError) as exc:
                if attempt < settings.LLM_MAX_RETRIES:
                    time.sleep(0.6 * (attempt + 1))
                    continue
                raise LLMProviderError("Gemini API request timed out or failed to connect.") from exc

        raise LLMProviderError("Gemini generation failed.")


class AnthropicLLMProvider(BaseLLMProvider):
    """Anthropic Messages API provider."""
    provider_name = "anthropic"

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model or "claude-3-5-haiku-latest"

    def generate(
        self,
        query: str,
        retrieved_context: str,
        has_retrieved_sources: bool = False,
        context_type: str = "general",
        meta_context: Optional[Dict[str, Any]] = None,
    ) -> str:
        meta_context = meta_context or {}
        system_prompt = _build_system_prompt(context_type, has_retrieved_sources)
        user_content = _build_user_prompt(query, retrieved_context, context_type, meta_context)

        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json",
        }
        body = {
            "model": self.model,
            "max_tokens": 700,
            "temperature": 0.3,
            "system": system_prompt,
            "messages": [{"role": "user", "content": user_content}],
        }
        with httpx.Client(timeout=httpx.Timeout(settings.LLM_TIMEOUT_SECONDS)) as client:
            res = client.post("https://api.anthropic.com/v1/messages", headers=headers, json=body)
        if res.status_code == 200:
            content_blocks = res.json().get("content", [])
            text = "".join(b.get("text", "") for b in content_blocks if b.get("type") == "text").strip()
            if text:
                return text
        raise LLMProviderError(f"Anthropic API returned HTTP {res.status_code}.")


def get_llm_provider() -> BaseLLMProvider:
    provider_name = settings.LLM_PROVIDER
    api_key = settings.LLM_API_KEY.strip()
    model = settings.LLM_MODEL.strip()

    if provider_name == "openai" and api_key:
        return OpenAICompatibleLLMProvider("openai", "https://api.openai.com/v1/chat/completions", api_key, model or "gpt-4o-mini")
    if provider_name == "groq" and api_key:
        return OpenAICompatibleLLMProvider("groq", "https://api.groq.com/openai/v1/chat/completions", api_key, model or "llama-3.3-70b-versatile")
    if provider_name == "gemini" and api_key:
        return GeminiLLMProvider(api_key, model or "gemini-2.0-flash")
    if provider_name == "anthropic" and api_key:
        return AnthropicLLMProvider(api_key, model or "claude-3-5-haiku-latest")

    return LocalGroundedLLMProvider()


llm_provider = get_llm_provider()
