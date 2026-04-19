from __future__ import annotations

import math
from typing import Any

from app.ai.factory import get_provider
from app.repositories.task_embedding_repository import TaskEmbeddingRepository


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return -1.0
    dot = 0.0
    na = 0.0
    nb = 0.0
    for x, y in zip(a, b):
        dot += x * y
        na += x * x
        nb += y * y
    denom = math.sqrt(na) * math.sqrt(nb)
    return dot / denom if denom else -1.0


class EmbeddingService:
    def __init__(self, repo: TaskEmbeddingRepository | None = None) -> None:
        self.repo = repo or TaskEmbeddingRepository()

    @staticmethod
    def build_text(*, title: str, description: str | None, tags: list[str], category: str | None) -> str:
        parts = [
            f"Title: {title}",
            f"Description: {description or ''}",
            f"Tags: {', '.join(tags)}",
            f"Category: {category or ''}",
        ]
        return "\n".join(parts).strip()

    def embed(self, text: str) -> list[float] | None:
        provider = get_provider()
        return provider.embed_text(text)

