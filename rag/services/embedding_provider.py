"""
Embedding provider abstraction producing fixed-dimension (384-d) L2-normalized vectors
compatible with Supabase pgvector(384).
"""

import hashlib
import math
import re
from typing import List
import httpx

from config import settings


def _l2_normalize(vec: List[float]) -> List[float]:
    norm = math.sqrt(sum(v * v for v in vec))
    if norm <= 1e-12:
        return vec
    return [v / norm for v in vec]


def _local_deterministic_embedding(text: str, dim: int = 384) -> List[float]:
    """
    Deterministic development fallback embedding using signed token + character n-gram
    feature hashing into `dim` dimensions with sublinear TF weighting and L2 normalization.
    """
    vec = [0.0] * dim
    tokens = re.findall(r"\w+", text.lower())
    if not tokens:
        return vec

    tf: dict[str, int] = {}
    for tok in tokens:
        tf[tok] = tf.get(tok, 0) + 1
        # Add 3-char subword n-grams for morphological similarity
        if len(tok) >= 4:
            for i in range(len(tok) - 2):
                gram = f"#{tok[i:i+3]}#"
                tf[gram] = tf.get(gram, 0) + 1

    for feat, count in tf.items():
        digest = hashlib.sha256(feat.encode("utf-8")).digest()
        idx = int.from_bytes(digest[:4], "big") % dim
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        weight = 1.0 + math.log(count)
        vec[idx] += sign * weight

    return _l2_normalize(vec)


class EmbeddingProvider:
    def __init__(self) -> None:
        self.dim = settings.EMBEDDING_DIM

    @property
    def provider_name(self) -> str:
        provider = settings.EMBEDDING_PROVIDER
        api_key = settings.EMBEDDING_API_KEY or settings.LLM_API_KEY
        if provider in ("openai", "gemini") and api_key:
            return provider
        return "local_dev_fallback"

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            return []

        provider = settings.EMBEDDING_PROVIDER
        api_key = (settings.EMBEDDING_API_KEY or settings.LLM_API_KEY).strip()

        if provider == "openai" and api_key:
            return self._embed_openai(texts, api_key)
        if provider == "gemini" and api_key:
            return self._embed_gemini(texts, api_key)

        return [_local_deterministic_embedding(t, self.dim) for t in texts]

    def embed_query(self, query: str) -> List[float]:
        return self.embed_texts([query])[0]

    def _embed_openai(self, texts: List[str], api_key: str) -> List[List[float]]:
        model = settings.EMBEDDING_MODEL or "text-embedding-3-small"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": model,
            "input": texts,
            "dimensions": self.dim,
        }
        with httpx.Client(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
            res = client.post("https://api.openai.com/v1/embeddings", headers=headers, json=payload)
            res.raise_for_status()
            data = res.json()["data"]
            data.sort(key=lambda item: item["index"])
            return [_l2_normalize(item["embedding"][: self.dim]) for item in data]

    def _embed_gemini(self, texts: List[str], api_key: str) -> List[List[float]]:
        model = settings.EMBEDDING_MODEL or "text-embedding-004"
        if not model.startswith("models/"):
            model = f"models/{model}"
        url = f"https://generativelanguage.googleapis.com/v1beta/{model}:batchEmbedContents?key={api_key}"
        requests_body = [
            {
                "model": model,
                "content": {"parts": [{"text": t}]},
                "outputDimensionality": self.dim,
            }
            for t in texts
        ]
        with httpx.Client(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
            res = client.post(url, json={"requests": requests_body})
            res.raise_for_status()
            embeddings = res.json().get("embeddings", [])
            return [_l2_normalize(item["values"][: self.dim]) for item in embeddings]


embedding_provider = EmbeddingProvider()
