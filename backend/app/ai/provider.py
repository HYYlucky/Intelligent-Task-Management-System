from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class ProviderInfo:
    provider: str
    model: str | None = None


class LLMProvider(ABC):
    @property
    @abstractmethod
    def info(self) -> ProviderInfo: ...

    @abstractmethod
    def parse_task_from_text(self, text: str) -> dict[str, Any]: ...

    @abstractmethod
    def suggest_task_metadata(self, payload: dict[str, Any]) -> dict[str, Any]: ...

    @abstractmethod
    def breakdown_task(self, payload: dict[str, Any]) -> dict[str, Any]: ...

    @abstractmethod
    def summarize_tasks(self, payload: dict[str, Any]) -> dict[str, Any]: ...

    def embed_text(self, text: str) -> list[float] | None:
        return None

